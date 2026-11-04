# T14 실내 타일 재질

모든 런타임 타일은 1024×1024 WebP이며 반복 UV를 사용합니다.

- rubber-tiles-* : Poly Haven Rubber Tiles, Amal Kumar, CC0. 고무 바닥 2m 타일.
- wood-floor-* : Poly Haven Wooden Floor 01, Charlotte Baglioni / Rico Cilliers, CC0. 요가·플랫폼·상판.
- painted-wall-* : Poly Haven Beige Wall 001, Dimitrios Savva / Rico Cilliers, CC0. 도장 벽 3m 타일.
- turf-fibers-1k.webp : 프로젝트 자체 생성, 컨디셔닝 트랙.
- rubber-speckle-1k.webp / oak-planks-1k.webp : 최초 자체 생성 재질, 변경 전후 비교 재현용 보존. 최종 런타임 미사용.

공식 출처·라이선스·저자·변환은 docs/ASSETS_LICENSES.md T14 절에, 원본/출력 SHA256은 docs/qa/T14/public-textures.json에 기록했습니다. 실행 스크립트는 docs/qa/T14/process-public-textures.py입니다. 공식 다운로드 원본은 저장소 외 LOCALAPPDATA 격리 폴더에 보관합니다.

외부 재질 8개 맵의 전송 크기는 합계 1,066,304 bytes입니다. Medium은 색상/노멀/거칠기, Low는 색상만 GPU 셰이더에 사용합니다. 외부 재질 8장+자체 잔디 1장의 RGBA8+mip GPU 상한은 48 MiB이며, 전체 장면 메모리는 QA의 실제 WebGL 할당 로그로 별도 보고합니다. 간판·그래픽·창밖 풍경은 각각 1K CanvasTexture를 공유하며 이미지 로고를 복사하지 않았습니다.
