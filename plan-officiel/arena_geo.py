"""Géométrie du Palais des Sports reconstruite depuis le plan officiel (image 1456x981).

Unités « u » : terrain rose de l'image = 18 x 9 u. Le modèle final est en mètres (u * K).
Repère : X le long du terrain (droite de l'image = +X), Z vers le côté proche (bas de l'image = +Z), Y vers le haut.
"""
import json, math, os
import numpy as np

# HERE est fourni par arena_build.py ; sinon, dossier de ce fichier.
if "HERE" not in globals():
    HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "")
DATA = json.load(open(HERE + "plan-officiel.json"))
POLY = DATA["polygons"]

# Coins du terrain rose mesurés dans l'image (gauche, haut, droite, bas)
COURT_IMG = np.array([[345.4, 430.4], [568.2, 265.3], [1119.4, 408.6], [935.2, 625.4]])
COURT_UV = np.array([[-9, 4.5], [-9, -4.5], [9, -4.5], [9, 4.5]], float)
CX, CY = 995.0, 457.5            # centre optique (image recadrée), résolu pour un terrain 18 x 9


def _homography():
    A = []
    for (X, Z), (u, v) in zip(COURT_UV, COURT_IMG):
        A.append([X, Z, 1, 0, 0, 0, -u * X, -u * Z, -u])
        A.append([0, 0, 0, X, Z, 1, -v * X, -v * Z, -v])
    _, _, vt = np.linalg.svd(np.array(A))
    Hm = vt[-1].reshape(3, 3)
    return Hm / Hm[2, 2]


HM = _homography()
HMI = np.linalg.inv(HM)


def _camera():
    h1, h2, h3 = HM[:, 0], HM[:, 1], HM[:, 2]
    num = (h1[0] - CX * h1[2]) * (h2[0] - CX * h2[2]) + (h1[1] - CY * h1[2]) * (h2[1] - CY * h2[2])
    f = math.sqrt(-num / (h1[2] * h2[2]))
    K = np.array([[f, 0, CX], [0, f, CY], [0, 0, 1]])
    Ki = np.linalg.inv(K)
    a1, a2, a3 = Ki @ h1, Ki @ h2, Ki @ h3
    lam = 2 / (np.linalg.norm(a1) + np.linalg.norm(a2))
    r1, r2, t = a1 * lam, a2 * lam, a3 * lam
    if t[2] < 0:
        r1, r2, t = -r1, -r2, -t
    rY = np.cross(r2, r1)
    R = np.stack([r1, rY, r2], 1)
    pc0 = R @ np.zeros(3) + t
    pc1 = R @ np.array([0, 3.0, 0]) + t
    if (K @ pc1)[1] / (K @ pc1)[2] > (K @ pc0)[1] / (K @ pc0)[2]:
        R = np.stack([r1, -rY, r2], 1)
    U, _, Vt = np.linalg.svd(R)
    R = U @ Vt
    return f, K, Ki, R, t


F, K, KI, R, T = _camera()
C = -R.T @ T


def proj(p):
    pc = R @ np.asarray(p, float) + T
    q = K @ pc
    return q[:2] / q[2]


def ray(u, v):
    d = R.T @ (KI @ np.array([u, v, 1.0]))
    return C, d / np.linalg.norm(d)


def ground(u, v, y=0.0):
    c, d = ray(u, v)
    s = (y - c[1]) / d[1]
    return c + s * d


# Lignes avant des tribunes (bord du sol bleu), relevées sur les blocs
XL, XR, ZF, ZN = -12.15, 11.90, -6.87, 7.18


def dist_out(x, z):
    dx = max(XL - x, 0.0, x - XR)
    dz = max(ZF - z, 0.0, z - ZN)
    return math.hypot(dx, dz)
