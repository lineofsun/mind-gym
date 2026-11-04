import { describe, expect, it, vi } from "vitest";
import {
  BoxGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshToonMaterial,
  Texture,
} from "three";
import { applyCharacterToonMaterials } from "../../lib/characters/toon-material.ts";

describe("shared character material", () => {
  it("preserves skin/clothing colors, vertex paint, maps and opacity without extra draw meshes", () => {
    const root = new Group();
    const texture = new Texture();
    const skin = new MeshStandardMaterial({ color: "#a77352", map: texture });
    const cloth = new MeshStandardMaterial({
      color: "#202733",
      alphaTest: 0.5,
    });
    const body = new Mesh(new BoxGeometry(), skin);
    body.geometry.setAttribute(
      "color",
      new Float32BufferAttribute(new Array(24 * 3).fill(1), 3),
    );
    const shirt = new Mesh(new BoxGeometry(), cloth);
    root.add(body, shirt);
    applyCharacterToonMaterials(root);
    expect(root.children).toHaveLength(2);
    expect(body.material).toBeInstanceOf(MeshToonMaterial);
    const material = body.material as unknown as MeshToonMaterial;
    expect(material.color.getHexString()).toBe("a77352");
    expect(material.map).toBe(texture);
    expect(material.vertexColors).toBe(true);
    expect(shirt.material.color.getHexString()).toBe("202733");
    expect(shirt.material.alphaTest).toBe(0.5);
    expect(body.castShadow || body.receiveShadow).toBe(false);
  });

  it("shares repeated materials and releases its ramp when the last material is disposed", () => {
    const root = new Group();
    const source = new MeshStandardMaterial();
    const a = new Mesh(new BoxGeometry(), source);
    const b = new Mesh(new BoxGeometry(), source);
    const c = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    root.add(a, b, c);
    const originalDisposed = vi.fn();
    source.addEventListener("dispose", originalDisposed);
    applyCharacterToonMaterials(root);
    expect(a.material).toBe(b.material);
    expect(originalDisposed).toHaveBeenCalledTimes(1);
    const ramp = (a.material as unknown as MeshToonMaterial).gradientMap!;
    const disposed = vi.fn();
    ramp.addEventListener("dispose", disposed);
    a.material.dispose();
    expect(disposed).not.toHaveBeenCalled();
    c.material.dispose();
    expect(disposed).toHaveBeenCalledTimes(1);
  });
});
