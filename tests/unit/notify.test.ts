import {
  buildJoinEmail,
  formatJoinTime,
  sendJoinNotification,
  type JoinNotification,
} from "@/lib/notify";

const notification: JoinNotification = {
  displayName: "Betti",
  pollTitle: "Wohin geht der nächste Ausflug?",
  pollUrl: "https://vegans.vercel.app/poll/abc",
  // 14:05 UTC = 16:05 Sommerzeit in Deutschland
  joinedAt: new Date("2026-09-23T14:05:00Z"),
};

describe("formatJoinTime", () => {
  it("zeigt deutsche Uhrzeit unabhaengig von der Server-Zeitzone", () => {
    expect(formatJoinTime(notification.joinedAt)).toBe("23.09.2026, 16:05 Uhr");
  });

  it("beruecksichtigt die Winterzeit", () => {
    expect(formatJoinTime(new Date("2026-01-10T08:30:00Z"))).toBe(
      "10.01.2026, 09:30 Uhr",
    );
  });
});

describe("buildJoinEmail", () => {
  it("enthaelt Name, Zeit, Titel und Link", () => {
    const email = buildJoinEmail(notification);

    expect(email.subject).toBe(
      "Betti hat sich eingetragen – Wohin geht der nächste Ausflug?",
    );
    expect(email.text).toContain("Name: Betti");
    expect(email.text).toContain("Zeit: 23.09.2026, 16:05 Uhr");
    expect(email.text).toContain("Abstimmung: Wohin geht der nächste Ausflug?");
    expect(email.text).toContain("Link: https://vegans.vercel.app/poll/abc");
    expect(email.html).toContain('href="https://vegans.vercel.app/poll/abc"');
  });

  it("maskiert HTML in Name und Titel", () => {
    const email = buildJoinEmail({
      ...notification,
      displayName: '<img src=x onerror="alert(1)">',
      pollTitle: "Tom & Jerry",
    });

    expect(email.html).not.toContain("<img");
    expect(email.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(email.html).toContain("Tom &amp; Jerry");
  });

  it("haelt den Betreff einzeilig", () => {
    const email = buildJoinEmail({ ...notification, displayName: "Betti\r\nBcc: x" });

    expect(email.subject).not.toMatch(/[\r\n]/);
  });
});

describe("sendJoinNotification", () => {
  const originalEnv = process.env;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NOTIFY_EMAIL;
    delete process.env.NOTIFY_FROM;
    fetchMock = jest.fn();
    global.fetch = fetchMock;
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it("verschickt nichts ohne RESEND_API_KEY", async () => {
    delete process.env.RESEND_API_KEY;

    await expect(sendJoinNotification(notification)).resolves.toEqual({ sent: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sendet an schmidt@schmidtschmidt.de ueber die Resend-API", async () => {
    process.env.RESEND_API_KEY = "re_test";
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    await expect(sendJoinNotification(notification)).resolves.toEqual({ sent: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    const body = JSON.parse(init.body);
    expect(body.to).toEqual(["schmidt@schmidtschmidt.de"]);
    expect(body.subject).toContain("Betti");
  });

  it("wirft nicht bei HTTP-Fehlern oder Netzwerkfehlern", async () => {
    process.env.RESEND_API_KEY = "re_test";

    fetchMock.mockResolvedValueOnce(new Response("forbidden", { status: 403 }));
    await expect(sendJoinNotification(notification)).resolves.toEqual({ sent: false });

    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await expect(sendJoinNotification(notification)).resolves.toEqual({ sent: false });
  });
});
