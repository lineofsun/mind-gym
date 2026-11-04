"use client";
import type { CSSProperties } from "react";
export type LandingSceneProps = {
  entered?: boolean;
  onEntered?: () => void;
  className?: string;
};
export default function LandingScene({ className = "" }: LandingSceneProps) {
  const zones = [
    ["유산소", "#22D3EE", 20, 20, 165, 150],
    ["하체", "#FF6B5B", 200, 20, 160, 150],
    ["상체", "#3D8BFF", 375, 20, 175, 150],
    ["요가·명상", "#8FBF9F", 20, 190, 165, 140],
    ["프리웨이트", "#FFB627", 200, 190, 350, 140],
    ["인포데스크", "#7C5CFF", 20, 350, 280, 90],
    ["포징 룸", "#E8B84A", 320, 350, 230, 90],
  ] as const;
  return (
    <div className={"mg-scene " + className}>
      <div className="mg-scene-caption">
        <span>당신의 첫 운동을 위한 공간</span>
        <strong>
          마음부터,
          <br />
          가볍게.
        </strong>
      </div>
      <svg
        className="mg-floorplan"
        viewBox="0 0 900 720"
        role="img"
        aria-label="유산소, 하체, 상체, 요가와 명상, 프리웨이트, 인포데스크, 포징 룸으로 나뉜 가상 헬스장 예시 배치"
      >
        <defs>
          <pattern
            id="floorgrid"
            width="30"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M30 0H0V30"
              fill="none"
              stroke="#39444b"
              strokeWidth=".6"
            />
          </pattern>
        </defs>
        <g transform="translate(430 155) matrix(.9 .4 -.85 .48 0 0)">
          <path
            d="M-14 -14H578V468H-14Z"
            fill="#151e25"
            stroke="#75818b"
            strokeWidth="5"
          />
          <path d="M-14 468H578V485H-14Z" fill="#0c1116" />
          <rect width="570" height="460" fill="url(#floorgrid)" />
          {zones.map(([name, color, x, y, w, h], i) => (
            <g key={name}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill={color}
                fillOpacity=".09"
                stroke={color}
                strokeWidth="2"
              />
              {i < 3 &&
                Array.from({ length: 6 }, (_, k) => (
                  <g
                    key={k}
                    transform={
                      "translate(" +
                      (x + 22 + (k % 3) * 48) +
                      " " +
                      (y + 30 + Math.floor(k / 3) * 62) +
                      ")"
                    }
                  >
                    <rect width="25" height="44" rx="3" fill="#56636d" />
                    <rect
                      x="4"
                      y="8"
                      width="17"
                      height="23"
                      rx="2"
                      fill="#12191f"
                    />
                    <path
                      d="M0 5V-12H25V5"
                      stroke="#acb5b9"
                      strokeWidth="3"
                      fill="none"
                    />
                  </g>
                ))}
              {i === 3 &&
                Array.from({ length: 6 }, (_, k) => (
                  <rect
                    key={k}
                    x={x + 18 + (k % 3) * 46}
                    y={y + 23 + Math.floor(k / 3) * 57}
                    width="28"
                    height="42"
                    rx="4"
                    fill="#8FBF9F"
                    fillOpacity=".5"
                  />
                ))}
              {i === 4 &&
                Array.from({ length: 4 }, (_, k) => (
                  <g
                    key={k}
                    transform={
                      "translate(" + (x + 35 + k * 78) + " " + (y + 45) + ")"
                    }
                  >
                    <rect width="36" height="60" fill="#655641" />
                    <path
                      d="M-8 10H45M0 -5V25M37 -5V25"
                      stroke="#a8b3bc"
                      strokeWidth="7"
                    />
                    <rect
                      x="9"
                      y="15"
                      width="15"
                      height="35"
                      rx="3"
                      fill="#232c34"
                    />
                  </g>
                ))}
              {i === 5 && (
                <rect
                  x={x + 80}
                  y={y + 22}
                  width="120"
                  height="38"
                  rx="15"
                  fill="#7c5cff"
                  fillOpacity=".6"
                />
              )}
              {i === 6 && (
                <ellipse
                  cx={x + w / 2}
                  cy={y + h / 2}
                  rx="54"
                  ry="30"
                  fill="#897237"
                />
              )}
              <text
                x={x + 10}
                y={y + h - 10}
                fill="#f0f4f7"
                fontSize="14"
                fontFamily="Pretendard Variable, sans-serif"
              >
                {name}
              </text>
            </g>
          ))}
          <path
            d="M-14 468V-14H578"
            stroke="#8a9ba6"
            strokeWidth="8"
            fill="none"
          />
          <path
            d="M-14 440V-45H578V-14"
            stroke="#485761"
            strokeWidth="5"
            fill="none"
          />
        </g>
      </svg>
      <div className="mg-scene-legend">
        {zones.map(([name, color]) => (
          <span key={name}>
            <i style={{ "--zone": color } as CSSProperties} />
            {name}
          </span>
        ))}
      </div>
      <p className="mg-scene-note">공간 미리보기 · 예시 배치</p>
    </div>
  );
}
