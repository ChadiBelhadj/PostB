import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0d7a5c",
          borderRadius: 16,
          color: "white",
          fontSize: 42,
          fontWeight: 800,
          position: "relative",
        }}
      >
        J
        <div style={{ position: "absolute", top: 8, right: 8, width: 14, height: 14, borderRadius: 7, background: "#ff8559" }} />
      </div>
    ),
    size,
  );
}
