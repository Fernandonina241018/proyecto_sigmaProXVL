// Núcleo estadístico aislado para WebAssembly.
//
// ABI C plana: JS reserva buffers f64 en la memoria wasm y llama a las
// funciones exportadas. Sin wasm-bindgen para no agregar toolchain.
//
// Primer caso: bootstrap de la media con el mismo PRNG (mulberry32) y el
// mismo orden de suma que indexx-stats-core.js, para paridad exacta.

use std::slice;

const ABI_VERSION: u32 = 1;

#[no_mangle]
pub extern "C" fn stats_abi_version() -> u32 {
    ABI_VERSION
}

/// Reserva `count` f64 alineados y zero-inicializados.
#[no_mangle]
pub extern "C" fn stats_alloc_f64(count: usize) -> *mut f64 {
    if count == 0 {
        return std::ptr::null_mut();
    }
    let boxed: Box<[f64]> = vec![0.0; count].into_boxed_slice();
    Box::into_raw(boxed) as *mut f64
}

#[no_mangle]
pub extern "C" fn stats_free_f64(ptr: *mut f64, count: usize) {
    if ptr.is_null() || count == 0 {
        return;
    }
    unsafe {
        let slice = std::ptr::slice_from_raw_parts_mut(ptr, count);
        drop(Box::from_raw(slice));
    }
}

struct Mulberry32 {
    state: u32,
}

impl Mulberry32 {
    #[inline]
    fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6D2B_79F5);
        let mut t = self.state;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        ((t ^ (t >> 14)) as f64) / 4_294_967_296.0
    }
}

/// Escribe en `out` las `b` medias de remuestras bootstrap de `values`.
/// Códigos: 0 OK, -1 puntero nulo, -2 n=0, -3 b<2.
#[no_mangle]
pub extern "C" fn bootstrap_mean(
    values_ptr: *const f64,
    n: usize,
    b: usize,
    seed: u32,
    out_ptr: *mut f64,
) -> i32 {
    if values_ptr.is_null() || out_ptr.is_null() {
        return -1;
    }
    if n == 0 {
        return -2;
    }
    if b < 2 {
        return -3;
    }

    let values = unsafe { slice::from_raw_parts(values_ptr, n) };
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, b) };
    let mut rng = Mulberry32 { state: seed };
    let nf = n as f64;

    for slot in out.iter_mut() {
        let mut sum = 0.0f64;
        for _ in 0..n {
            let idx = (rng.next_f64() * nf) as usize;
            sum += values[idx];
        }
        *slot = sum / nf;
    }

    0
}
