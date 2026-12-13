import {
  AdditiveBlending, Color, DataTexture, LinearFilter, LinearMipMapLinearFilter,
  MeshPhysicalMaterial, PointLight, RepeatWrapping, Sprite, SpriteMaterial
} from 'three'

// One repeatable tile. Channels store grain, limestone mottling and pinholes.
export function makeGrain(size = 512) {
  let seed = 3481748
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const pixels = new Uint8Array(size * size * 4)
  const fields = [8, 16, 32, 64, 128, 256].map(n => {
    const a = Float32Array.from({ length: n * n }, random)
    const at = (x,y) => a[(y % n) * n + (x % n)]
    return (u,v) => {
      const x = u * n, y = v * n, i = x | 0, j = y | 0
      const f = x - i, g = y - j
      const p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g)
      return ((1 - p) * at(i,j) + p * at(i+1,j)) * (1 - q) +
             ((1 - p) * at(i,j+1) + p * at(i+1,j+1)) * q
    }
  })
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      let n = 0, w = 1, weight = 0, last
      for (const field of fields) {
        last = field(x / size, y / size)
        n += last * w
        weight += w
        w *= 0.84
      }
      pixels[i] = random() * 255
      pixels[i+1] = n / weight * 255
      pixels[i+2] = Math.max(0, last - .72) * 900
      pixels[i+3] = 255
    }
  }
  const t = new DataTexture(pixels, size, size)
  t.magFilter = LinearFilter
  t.minFilter = LinearMipMapLinearFilter
  t.wrapS = t.wrapT = RepeatWrapping
  t.generateMipmaps = t.needsUpdate = true
  return t
}

export function makeHalo() {
  const data = new Uint8Array(128 * 128 * 4).fill(255)
  for (let i = 0; i < data.length; i += 4) {
    const r = Math.hypot((i/4 % 128) - 63.5, Math.floor(i/512) - 63.5) / 64
    data[i + 3] = 255 * Math.max(0, 1 - r * r) ** 4
  }
  const t = new DataTexture(data, 128, 128)
  t.magFilter = t.minFilter = LinearFilter
  t.needsUpdate = true
  return t
}

const finishes = {
  porcelain: { color: 0xdecbb6, roughness: .76, bumpScale: .22 },
  pearl: { color: 0xe5d9c9, roughness: .42, clearcoat: .17, clearcoatRoughness: .34, bumpScale: .075 },
  stone: { color: 0xceb59d, roughness: .8, bumpScale: .3 },
  opal: { color: 0xe3dacd, roughness: .54, clearcoat: .18, clearcoatRoughness: .38, bumpScale: .055 },
  brass: { color: 0xe6bd82, roughness: .29, metalness: .93 },
  bronze: { color: 0xae7d50, roughness: .32, metalness: .9 }
}

// Calibrated for a warm-adapted room. Values are in linear working space.
export const temperatures = {
  2400: new Color(1.18, .312, .065),
  3000: new Color(1, .53, .21),
  4500: new Color(.72, .825, 1)
}

export function createKit(grain, soft) {
  const emitters = [], lights = [], halos = []
  return {
    surface(kind, options = {}) {
      const preset = finishes[kind]
      return new MeshPhysicalMaterial({
        bumpMap: preset.bumpScale ? grain : null, ...preset, ...options
      })
    },
    glow(material, strength = 1) {
      emitters.push({ material, strength })
      return material
    },
    light(x, y, z, power, range) {
      const light = new PointLight(0xffffff, power, range, 2)
      light.position.set(x, y, z)
      lights.push({ light, power })
      return light
    },
    halo(x, y, z, diameter, opacity) {
      const sprite = new Sprite(new SpriteMaterial({
        map: soft, transparent: true, depthWrite: false, blending: AdditiveBlending
      }))
      sprite.position.set(x, y, z)
      sprite.scale.setScalar(diameter)
      halos.push({ sprite, opacity })
      return sprite
    },
    setLight(color, level) {
      for (const { material, strength } of emitters) {
        material.emissive.copy(color).multiplyScalar(2.6 * strength * level)
      }
      for (const { light, power } of lights) {
        light.color.copy(color)
        light.intensity = level * power
      }
      for (const { sprite, opacity } of halos) {
        sprite.material.color.copy(color)
        sprite.material.opacity = level * opacity
        sprite.visible = level > .001
      }
    }
  }
}
