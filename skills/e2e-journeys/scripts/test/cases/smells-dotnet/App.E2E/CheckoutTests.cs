public class CheckoutTests
{
    [Fact(DisplayName = "J-2", Skip = "flaky")]
    public async Task J2() { await page.WaitForTimeoutAsync(1000); }
    [Fact]
    public async Task J1()
    {
        await Task.Delay(100);
        Thread.Sleep(10);
        var at = DateTime.UtcNow;
        var url = @"http://x//y";
        await page.Locator("xpath=//button").ClickAsync();
        await page.GetByTestId("a.b.c.d").ClickAsync();
    }
    [Ignore("later")]
    public void J3() {}
}
