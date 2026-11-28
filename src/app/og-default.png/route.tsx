import { ImageResponse } from "next/og";

// Fallback social card for pages without a work image. Next caches the rendered PNG after the first request.
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          padding: "80px",
          background: "#ffffff",
          color: "#000000",
        }}
      >
        <div style={{ fontSize: 104, fontWeight: 600, letterSpacing: "-0.02em" }}>Swati Garg</div>
        <div style={{ marginTop: 24, fontSize: 40, color: "#6b6b6b" }}>Paintings</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
