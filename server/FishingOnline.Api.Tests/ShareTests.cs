using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace FishingOnline.Api.Tests;

public sealed class ShareTests(PostgresServer postgres) : GameTestBase(postgres)
{
    private const string Perch = "perch";

    /// <summary>PNG chỉ gồm chữ ký và IHDR: đủ cho kiểm tra định dạng/kích thước của Server (không cần ảnh thật).</summary>
    private static string Png(int width, int height)
    {
        var bytes = new byte[33];
        new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, (byte)'I', (byte)'H', (byte)'D', (byte)'R' }.CopyTo(bytes, 0);
        System.Buffers.Binary.BinaryPrimitives.WriteInt32BigEndian(bytes.AsSpan(16), width);
        System.Buffers.Binary.BinaryPrimitives.WriteInt32BigEndian(bytes.AsSpan(20), height);
        return Convert.ToBase64String(bytes);
    }

    private async Task<HttpClient> SignedInAsync(string uid)
    {
        var login = await ReadDataAsync(await App.CreateClient().PostAsJsonAsync("/api/v1/auth/login", new { firebaseIdToken = "uid:" + uid }));
        var client = App.CreateClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer", login.GetProperty("accessToken").GetString());
        return client;
    }

    [Fact]
    public async Task Upload_ThenPageAndImageAreServed()
    {
        var client = await SignedInAsync("sharer");
        var png = Png(1200, 630);
        var id = (await ReadDataAsync(await client.PostAsJsonAsync("/api/v1/me/share-card", new { png }))).GetProperty("id").GetString()!;

        var image = await App.CreateClient().GetAsync($"/api/v1/share/card/{id}.png");
        Assert.Equal(HttpStatusCode.OK, image.StatusCode);
        Assert.Equal("image/png", image.Content.Headers.ContentType!.MediaType);
        Assert.Equal(Convert.FromBase64String(png), await image.Content.ReadAsByteArrayAsync());

        var page = await App.CreateClient().GetStringAsync($"/api/v1/share/fish?s={Perch}&i=CaMoi&c={id}");
        Assert.Contains($"og:image\" content=\"http://localhost/api/v1/share/card/{id}.png", page);
        Assert.Contains("og:title", page);
        Assert.Contains("pier.html", page);
    }

    [Fact]
    public async Task Page_WithoutCard_UsesDefaultFishImage()
    {
        var page = await App.CreateClient().GetStringAsync($"/api/v1/share/fish?s={Perch}&i=CaMoi");
        Assert.Contains("/assets/share/CaMoi.png", page);
    }

    [Fact]
    public async Task Page_BadInput_NotFound()
    {
        var anon = App.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/v1/share/fish?s=nope&i=CaMoi")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync($"/api/v1/share/fish?s={Perch}&i=..%2Fsecret")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/v1/share/card/..%2Fx.png")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync($"/api/v1/share/card/{new string('a', 32)}.png")).StatusCode);
    }

    [Fact]
    public async Task Upload_RejectsWrongSizeNotPngAndAnonymous()
    {
        var client = await SignedInAsync("picky");
        await AssertErrorAsync(await client.PostAsJsonAsync("/api/v1/me/share-card", new { png = Png(800, 600) }), 400, "VALIDATION_FAILED");
        await AssertErrorAsync(await client.PostAsJsonAsync("/api/v1/me/share-card", new { png = Convert.ToBase64String(new byte[64]) }), 400, "VALIDATION_FAILED");
        await AssertErrorAsync(await client.PostAsJsonAsync("/api/v1/me/share-card", new { png = "###" }), 400, "VALIDATION_FAILED");
        await AssertErrorAsync(await App.CreateClient().PostAsJsonAsync("/api/v1/me/share-card", new { png = Png(1200, 630) }), 401, "UNAUTHENTICATED");
    }

    [Fact]
    public async Task Upload_LimitedPerHour()
    {
        var client = await SignedInAsync("spammer");
        var png = Png(1200, 630);
        for (var i = 0; i < 30; i++) (await client.PostAsJsonAsync("/api/v1/me/share-card", new { png })).EnsureSuccessStatusCode();

        await AssertErrorAsync(await client.PostAsJsonAsync("/api/v1/me/share-card", new { png }), 429, "RATE_LIMITED");
    }
}
