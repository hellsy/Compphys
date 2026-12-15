"""Computes the first 300 non-trivial zeros of the Riemann zeta function (imaginary parts) with mpmath.
The values are pasted as ZEROS into primes_geometry.js (scenes 00, 08 and 09)."""
import mpmath

mpmath.mp.dps = 15
print('const ZEROS = [' + ','.join(f'{float(mpmath.zetazero(n).imag):.4f}' for n in range(1, 301)) + '];')
