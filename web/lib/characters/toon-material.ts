import {
  DataTexture,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RGBAFormat,
  Texture,
} from "three";
import type {
  BufferGeometry,
  Material,
  MeshStandardMaterial,
  Object3D,
} from "three";

/** Release a model owned by one loader, including its newly textured GLB maps. */
export function disposeCharacterModel(root: Object3D): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    geometries.add(node.geometry);
    for (const material of Array.isArray(node.material)
      ? node.material
      : [node.material]) {
      materials.add(material);
      for (const [key, value] of Object.entries(material)) {
        // The shared ramp is released by its final material's disposal listener.
        if (value instanceof Texture && key !== "gradientMap")
          textures.add(value);
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

export type CharacterShadingMode = "toon" | "soft-toon" | "unlit";

export interface CharacterShadingOptions {
  mode?: CharacterShadingMode;
}

/** Preserve baked artwork when requested, or apply the shared character lighting. */
export function applyCharacterToonMaterials(
  root: Object3D,
  options: CharacterShadingOptions = {},
): void {
  const gradient = new DataTexture(
    new Uint8Array([72, 72, 72, 255, 164, 164, 164, 255, 250, 250, 250, 255]),
    3,
    1,
    RGBAFormat,
  );
  gradient.name = "MIND GYM character light bands";
  gradient.minFilter = NearestFilter;
  gradient.magFilter = NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;

  const converted = new Map<string, Material>();
  const originals = new Set<Material>();
  const liveMaterials = new Set<Material>();
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const sources = Array.isArray(node.material)
      ? node.material
      : [node.material];
    const hasColors = Boolean(node.geometry.getAttribute("color"));
    const materials = sources.map((source: MeshStandardMaterial) => {
      const metadataMode: unknown = node.userData.mindGymShading;
      const mode =
        options.mode ??
        (metadataMode === "unlit" ||
        metadataMode === "soft-toon" ||
        metadataMode === "toon"
          ? metadataMode
          : (source as unknown as MeshBasicMaterial).isMeshBasicMaterial
            ? "unlit"
            : "toon");
      const key = `${source.uuid}:${hasColors}:${mode}`;
      const cached = converted.get(key);
      if (cached) return cached;
      if (mode === "unlit") {
        const unlit = new MeshBasicMaterial({
          color: source.color,
          map: source.map ?? null,
          vertexColors: source.vertexColors || hasColors,
          side: source.side,
          transparent: source.transparent,
          opacity: source.opacity,
          alphaTest: source.alphaTest,
          alphaMap: source.alphaMap ?? null,
          depthWrite: source.depthWrite,
          toneMapped: false,
        });
        unlit.name = source.name;
        liveMaterials.add(unlit);
        unlit.addEventListener("dispose", () => {
          liveMaterials.delete(unlit);
          if (liveMaterials.size === 0) gradient.dispose();
        });
        converted.set(key, unlit);
        originals.add(source);
        return unlit;
      }
      const toon = new MeshToonMaterial({
        color: source.color,
        map: source.map ?? null,
        vertexColors: source.vertexColors || hasColors,
        gradientMap: gradient,
        side: source.side,
        transparent: source.transparent,
        opacity: source.opacity,
        alphaTest: source.alphaTest,
        alphaMap: source.alphaMap ?? null,
        normalMap: source.normalMap ?? null,
        normalScale: source.normalScale,
        depthWrite: source.depthWrite,
        emissive: source.emissive ?? 0x000000,
        emissiveIntensity: source.emissiveIntensity ?? 1,
      });
      toon.name = source.name;
      toon.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <gradientmap_pars_fragment>",
          `
          uniform sampler2D gradientMap;
          vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
            float light = dot(normal, lightDirection) * 0.5 + 0.5;
            float width = max(fwidth(light), 0.065);
            float low = texture2D(gradientMap, vec2(1.0 / 6.0, 0.5)).r;
            float mid = texture2D(gradientMap, vec2(0.5, 0.5)).r;
            float high = texture2D(gradientMap, vec2(5.0 / 6.0, 0.5)).r;
            float band = mix(low, mid, smoothstep(1.0 / 3.0 - width, 1.0 / 3.0 + width, light));
            return vec3(mix(band, high, smoothstep(2.0 / 3.0 - width, 2.0 / 3.0 + width, light)));
          }
          `,
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          // Normal and view position already include skinning and morph targets.
          float mgFacing = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
          float mgEdge = clamp(fwidth(mgFacing) * 0.8, 0.012, 0.055);
          float mgContour = 1.0 - smoothstep(0.015, 0.015 + mgEdge, mgFacing);
          float mgRim = pow(1.0 - mgFacing, 3.0) * 0.10;
          vec3 mgRimColor = mix(diffuseColor.rgb, vec3(0.72, 0.79, 0.86), 0.24);
          outgoingLight += mgRimColor * mgRim;
          outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.22, mgContour * 0.72);
          #include <opaque_fragment>
          `,
        );
        if (mode === "soft-toon") {
          // Continuous wrapped diffuse lighting avoids visible ramp bands on round faces.
          shader.fragmentShader = shader.fragmentShader
            .replace(
              /vec3 getGradientIrradiance\(vec3 normal, vec3 lightDirection\) \{[\s\S]*?\n          \}/,
              `vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
              float light = dot(normal, lightDirection) * 0.5 + 0.5;
              return vec3(mix(0.28, 0.98, smoothstep(0.0, 1.0, light)));
            }`,
            )
            .replace("mgContour * 0.72", "0.0")
            .replace("* 0.10;", "* 0.06;");
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            "outgoingLight = mix(diffuseColor.rgb, outgoingLight, 0.24);\n#include <opaque_fragment>",
          );
        }
      };
      toon.customProgramCacheKey = () => `mind-gym-character-toon-v4-${mode}`;
      liveMaterials.add(toon);
      // The model loader owns materials; its existing disposal also releases the ramp.
      toon.addEventListener("dispose", () => {
        liveMaterials.delete(toon);
        if (liveMaterials.size === 0) gradient.dispose();
      });
      converted.set(key, toon);
      originals.add(source);
      return toon;
    });
    node.material = Array.isArray(node.material) ? materials : materials[0];
    node.castShadow = false;
    node.receiveShadow = false;
  });
  originals.forEach((material) => material.dispose());
  if (liveMaterials.size === 0) gradient.dispose();
}
