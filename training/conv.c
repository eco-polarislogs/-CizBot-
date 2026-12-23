// Evrişim katmanının WebAssembly çekirdeği (4'lü vektör komutları). public/js/core/conv.js bundan üretilir:
//   clang --target=wasm32 -O3 -ffast-math -msimd128 -nostdlib -Wl,--no-entry -Wl,--export=conv -Wl,--export=__heap_base -Wl,-z,stack-size=4096 -o conv.wasm conv.c
//   node -e "require('fs').writeFileSync('../public/js/core/conv.js', '// training/conv.c dosyasından derlendi\nexport const WASM = \'' + require('fs').readFileSync('conv.wasm', 'base64') + '\';\n')"
#include <wasm_simd128.h>

void conv(const float *restrict x, float *restrict y, const float *restrict w, const float *restrict b, int size, int I, int O) {
  const v128_t zero = wasm_f32x4_splat(0);
  for (int r = 0; r < size; r++) for (int c = 0; c < size; c++) {
    int a0 = r ? 0 : 1, a1 = r < size - 1 ? 3 : 2, d0 = c ? 0 : 1, d1 = c < size - 1 ? 3 : 2;
    float *out = y + (r * size + c) * O;
    for (int o = 0; o < O; o += 8) {
      v128_t s0 = wasm_v128_load(b + o), s1 = wasm_v128_load(b + o + 4);
      for (int a = a0; a < a1; a++) for (int d = d0; d < d1; d++) {
        const float *in = x + ((r + a - 1) * size + c + d - 1) * I, *k = w + (a * 3 + d) * I * O + o;
        for (int i = 0; i < I; i++, k += O) {
          v128_t v = wasm_v128_load32_splat(in + i);
          s0 = wasm_f32x4_add(s0, wasm_f32x4_mul(v, wasm_v128_load(k)));
          s1 = wasm_f32x4_add(s1, wasm_f32x4_mul(v, wasm_v128_load(k + 4)));
        }
      }
      wasm_v128_store(out + o, wasm_f32x4_max(s0, zero));
      wasm_v128_store(out + o + 4, wasm_f32x4_max(s1, zero));
    }
  }
}
