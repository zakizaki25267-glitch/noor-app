import { ImageResponse } from "next/og";

export function renderIcon(size: number) {
  const moon = size * 0.46;
  const cut = moon * 0.82;
  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #12402f 0%, #04160f 100%)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: size * 0.7,
            height: size * 0.7,
            borderRadius: "50%",
            border: `${Math.max(2, size * 0.012)}px solid rgba(227,185,79,0.35)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: size * 0.5 - moon / 2 - size * 0.03,
            top: size * 0.5 - moon / 2,
            width: moon,
            height: moon,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #f3dc92, #e3b94f)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: size * 0.5 - moon / 2 + size * 0.07,
            top: size * 0.5 - moon / 2 - size * 0.015,
            width: cut,
            height: cut,
            borderRadius: "50%",
            background: "#0b2c21",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: size * 0.62,
            top: size * 0.4,
            width: size * 0.06,
            height: size * 0.06,
            borderRadius: "50%",
            background: "#f3dc92",
            display: "flex",
          }}
        />
      </div>
    ),
    { width: size, height: size },
  );
}
