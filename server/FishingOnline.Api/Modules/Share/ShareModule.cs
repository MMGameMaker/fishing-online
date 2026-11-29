using System.Collections.Concurrent;
using System.Net;
using System.Text.RegularExpressions;
using FishingOnline.Api.Modules.Common;
using FishingOnline.Api.Modules.Config;
using FishingOnline.Api.Modules.Identity;

namespace FishingOnline.Api.Modules.Share;

/// <summary>
/// Chia sẻ con cá lên Facebook (2026-11-28). Facebook không cho đính kèm ảnh qua link, mà đọc thẻ Open Graph của trang được chia sẻ:
/// Client vẽ thẻ nhận cá thành ảnh 1200x630 rồi đẩy lên đây (<c>POST /me/share-card</c>), trang <c>/share/fish</c> trỏ og:image vào ảnh đó.
/// Hai API công khai chỉ đọc; ảnh tải lên bị giới hạn kích thước, định dạng PNG đúng 1200x630 và số lần mỗi người.
/// </summary>
public static partial class ShareModule
{
    private const string SharePath = "/api/v1/share/fish";
    private const string CardPath = "/api/v1/share/card";
    private const string GamePage = "/pier.html";
    public const int CardWidth = 1200;
    public const int CardHeight = 630;
    public const int MaxCardBytes = 600_000;
    private const int MaxUploadsPerHour = 30;
    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    /// <summary>Tên file ảnh cá mặc định (public/assets/share/&lt;tên&gt;.png); chỉ chữ và số để không thể trỏ ra ngoài thư mục.</summary>
    [GeneratedRegex("^[A-Za-z0-9]{1,40}$")]
    private static partial Regex ImageNamePattern();

    [GeneratedRegex("^[0-9a-f]{32}$")]
    private static partial Regex CardIdPattern();

    private static readonly ConcurrentDictionary<Guid, (DateTimeOffset WindowStart, int Count)> Uploads = new();

    public sealed record ShareCardRequest(string Png);

    public static string CardDirectory(IConfiguration configuration) =>
        configuration["Share:CardDirectory"] is { Length: > 0 } configured
            ? configured
            : Path.Combine(AppContext.BaseDirectory, "share-cards");

    public static WebApplication MapShareModule(this WebApplication app)
    {
        app.MapGet(SharePath, (string s, string i, string? c, HttpContext http, IConfigProvider configs, IConfiguration configuration) =>
        {
            var fish = configs.Current.Fish.FirstOrDefault(row => row.SpeciesId == s);
            if (fish is null || !ImageNamePattern().IsMatch(i)) return Results.NotFound();
            var baseUrl = PublicBase(http, configuration["Community:ShareUrl"]);
            var hasCard = c is not null && CardIdPattern().IsMatch(c) && File.Exists(Path.Combine(CardDirectory(configuration), c + ".png"));
            var image = hasCard ? $"{baseUrl}{CardPath}/{c}.png" : $"{baseUrl}/assets/share/{i}.png";
            return Results.Content(Render(baseUrl, fish.Name, image, http.Request.QueryString.Value ?? string.Empty), "text/html; charset=utf-8");
        });

        app.MapGet(CardPath + "/{id}.png", (string id, IConfiguration configuration) =>
        {
            if (!CardIdPattern().IsMatch(id)) return Results.NotFound();
            var path = Path.Combine(CardDirectory(configuration), id + ".png");
            return File.Exists(path)
                ? Results.File(path, "image/png", enableRangeProcessing: false)
                : Results.NotFound();
        });

        app.MapPost("/api/v1/me/share-card", async (ShareCardRequest request, ICurrentPlayer player, IConfiguration configuration, TimeProvider time, CancellationToken ct) =>
        {
            if (!TryDecodePng(request.Png, out var bytes)) throw new GameException(ErrorCatalog.ValidationFailed);
            if (!AllowUpload(player.PlayerId, time.GetUtcNow())) throw new GameException("RATE_LIMITED");
            var directory = CardDirectory(configuration);
            Directory.CreateDirectory(directory);
            var id = Guid.NewGuid().ToString("N");
            await File.WriteAllBytesAsync(Path.Combine(directory, id + ".png"), bytes, ct);
            return ApiResult.Ok(new { id });
        }).RequireAuthorization();
        return app;
    }

    /// <summary>PNG hợp lệ: chữ ký đúng, không quá lớn, và phần IHDR báo đúng 1200x630.</summary>
    public static bool TryDecodePng(string? base64, out byte[] bytes)
    {
        bytes = [];
        if (string.IsNullOrEmpty(base64) || base64.Length > MaxCardBytes * 4 / 3 + 8) return false;
        try
        {
            bytes = Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            return false;
        }
        if (bytes.Length is < 33 or > MaxCardBytes) return false;
        if (!bytes.AsSpan(0, 8).SequenceEqual(PngSignature)) return false;
        // IHDR: độ dài 13 ("IHDR"), rồi rộng và cao 4 byte mỗi số (big-endian) ở byte 16..23.
        if (bytes[12] != 'I' || bytes[13] != 'H' || bytes[14] != 'D' || bytes[15] != 'R') return false;
        var width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
        var height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
        return width == CardWidth && height == CardHeight;
    }

    private static bool AllowUpload(Guid playerId, DateTimeOffset now)
    {
        var state = Uploads.AddOrUpdate(
            playerId,
            _ => (now, 1),
            (_, current) => now - current.WindowStart >= TimeSpan.FromHours(1) ? (now, 1) : (current.WindowStart, current.Count + 1));
        return state.Count <= MaxUploadsPerHour;
    }

    /// <summary>
    /// Gốc địa chỉ công khai của game: lấy từ Community:ShareUrl nếu có. Không thì dùng host của yêu cầu, https trừ khi chạy local
    /// (Caddy trước Tailscale Funnel chỉ thấy http nên không tin được scheme của yêu cầu).
    /// </summary>
    public static string PublicBase(HttpContext http, string? configuredShareUrl)
    {
        if (Uri.TryCreate(configuredShareUrl, UriKind.Absolute, out var configured) && configured.Scheme == Uri.UriSchemeHttps)
            return configured.GetLeftPart(UriPartial.Authority);
        var host = http.Request.Host;
        var local = host.Host is "localhost" or "127.0.0.1" or "[::1]";
        return $"{(local ? http.Request.Scheme : "https")}://{host}";
    }

    public static string Render(string baseUrl, string fishName, string imageUrl, string query)
    {
        static string enc(string value) => WebUtility.HtmlEncode(value);
        var title = $"Mình vừa câu được {fishName}!";
        const string description = "Vào Fishing Online câu cá cùng mình.";
        var self = $"{baseUrl}{SharePath}{query}";
        var game = $"{baseUrl}{GamePage}";
        return $$"""
            <!doctype html>
            <html lang="vi">
            <head>
            <meta charset="utf-8">
            <title>{{enc(title)}}</title>
            <meta property="og:type" content="website">
            <meta property="og:site_name" content="Fishing Online">
            <meta property="og:title" content="{{enc(title)}}">
            <meta property="og:description" content="{{enc(description)}}">
            <meta property="og:url" content="{{enc(self)}}">
            <meta property="og:image" content="{{enc(imageUrl)}}">
            <meta property="og:image:width" content="1200">
            <meta property="og:image:height" content="630">
            <meta name="twitter:card" content="summary_large_image">
            <script>location.replace({{System.Text.Json.JsonSerializer.Serialize(game)}});</script>
            </head>
            <body><a href="{{enc(game)}}">{{enc(title)}}</a></body>
            </html>
            """;
    }
}
