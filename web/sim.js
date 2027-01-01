const STATE_LEN = 1384
const SHOTS = 32
const SHOT_N = 12
const ROCKS = 104
const ROCK_N = 64
const BITS = 616
const BIT_N = 128
const TAU = 6.2831855
const TURN = 4.6
const THRUST = 430.0
const SHIP_R = 12.0

function rnd(g) {
    let s = (Math.trunc(g[0]) * 75 + 74) % 65537
    g[0] = s
    return s / 65537.0
}

function wrap(v, size) {
    if (v < 0.0) { return v + size }
    if (v >= size) { return v - size }
    return v
}

function gap(a, b, size) {
    let d = a - b
    if (d > size * 0.5) { return d - size }
    if (d < size * -0.5) { return d + size }
    return d
}

function near(g, ax, ay, bx, by, r) {
    let dx = gap(ax, bx, g[1])
    let dy = gap(ay, by, g[2])
    return dx * dx + dy * dy < r * r
}

function rock_radius(size) {
    if (size > 2.5) { return 46.0 }
    if (size > 1.5) { return 26.0 }
    return 14.0
}

function signal(g, bit) {
    let e = Math.trunc(g[15])
    g[15] = (e | bit)
}

function burst(g, x, y, count, speed) {
    let left = count
    let i = 0
    while (i < BIT_N) {
        if (left == 0) { return }
        let p = BITS + i * 6
        if (g[p] <= 0.0) {
            let a = rnd(g) * TAU
            let v = speed * (0.25 + rnd(g))
            let life = 0.35 + rnd(g) * 0.6
            g[p] = life
            g[p + 1] = x
            g[p + 2] = y
            g[p + 3] = Math.cos(a) * v
            g[p + 4] = Math.sin(a) * v
            g[p + 5] = life
            left -= 1
        }
        i += 1
    }
}

function spawn_rock(g, size, x, y) {
    let i = 0
    while (i < ROCK_N) {
        let r = ROCKS + i * 8
        if (g[r] == 0.0) {
            let a = rnd(g) * TAU
            let v = (34.0 + rnd(g) * 46.0) * (1.0 + (3.0 - size) * 0.45) + g[5] * 3.0
            g[r] = size
            g[r + 1] = x
            g[r + 2] = y
            g[r + 3] = Math.cos(a) * v
            g[r + 4] = Math.sin(a) * v
            g[r + 5] = rnd(g) * TAU
            g[r + 6] = (rnd(g) - 0.5) * 2.4
            g[r + 7] = rnd(g) * 1000.0
            return
        }
        i += 1
    }
}

function start_wave(g) {
    g[5] = g[5] + 1.0
    let count = Math.floor(Math.min(g[5] + 3.0, 11.0))
    let n = 0.0
    while (n < count) {
        let x = wrap(g[7] + g[1] * (0.32 + rnd(g) * 0.36), g[1])
        let y = wrap(g[8] + g[2] * (0.32 + rnd(g) * 0.36), g[2])
        spawn_rock(g, 3.0, x, y)
        n += 1.0
    }
    g[16] = 0.0
    signal(g, 16)
}

function place_ship(g) {
    g[7] = g[1] * 0.5
    g[8] = g[2] * 0.5
    g[9] = 0.0
    g[10] = 0.0
    g[11] = TAU * -0.25
    g[12] = 0.0
    g[13] = 2.5
    g[14] = 0.0
}

function start_game(g) {
    let i = 3
    while (i < STATE_LEN) {
        g[i] = 0.0
        i += 1
    }
    g[4] = 3.0
    g[6] = 1.0
    g[25] = 14.0
    g[26] = 10000.0
    place_ship(g)
    start_wave(g)
}

function add_score(g, points) {
    g[3] = g[3] + points
    if (g[3] >= g[26]) {
        g[26] = g[26] + 10000.0
        g[4] = g[4] + 1.0
        signal(g, 64)
    }
}

function fire(g, x, y, a, vx, vy, owner) {
    let i = 0
    while (i < SHOT_N) {
        let b = SHOTS + i * 6
        if (g[b] <= 0.0) {
            let speed = (owner == 1.0) ? 560.0 : 300.0
            g[b] = (owner == 1.0) ? 0.85 : 1.6
            g[b + 1] = x
            g[b + 2] = y
            g[b + 3] = Math.cos(a) * speed + vx
            g[b + 4] = Math.sin(a) * speed + vy
            g[b + 5] = owner
            signal(g, 1)
            return
        }
        i += 1
    }
}

function break_rock(g, r, scored) {
    let size = g[r]
    let x = g[r + 1]
    let y = g[r + 2]
    g[r] = 0.0
    if (size > 1.5) {
        spawn_rock(g, size - 1.0, x, y)
        spawn_rock(g, size - 1.0, x, y)
    }
    burst(g, x, y, Math.trunc((size * 6.0)), 60.0 + size * 40.0)
    if (size > 2.5) { signal(g, 4) } else { signal(g, 2) }
    if (scored) {
        let points = (size > 2.5) ? 20.0 : (size > 1.5) ? 50.0 : 100.0
        add_score(g, points)
    }
}

function lose_ship(g) {
    burst(g, g[7], g[8], 40, 230.0)
    g[4] = g[4] - 1.0
    g[14] = 1.8
    g[17] = 1.0
    g[18] = 0.0
    signal(g, 8)
}

function turn_toward(a, aim, limit) {
    let s = Math.sin(aim - a)
    let c = Math.cos(aim - a)
    if (c > 0.0 && Math.abs(s) <= limit) { return aim }
    if (s >= 0.0) { return a + limit }
    return a - limit
}

function fly(g, keys, aim, dt) {
    let a = g[11]
    if ((keys & 1) != 0) { a -= TURN * dt }
    if ((keys & 2) != 0) { a += TURN * dt }
    if ((keys & 32) != 0) { a = turn_toward(a, aim, TURN * 2.0 * dt) }
    g[11] = a
    g[18] = 0.0
    if ((keys & 4) != 0) {
        g[9] = g[9] + Math.cos(a) * THRUST * dt
        g[10] = g[10] + Math.sin(a) * THRUST * dt
        g[18] = 1.0
    }
    let drag = 1.0 - 0.55 * dt
    g[9] = g[9] * drag
    g[10] = g[10] * drag
    g[7] = wrap(g[7] + g[9] * dt, g[1])
    g[8] = wrap(g[8] + g[10] * dt, g[2])
    g[13] = Math.max(g[13] - dt, 0.0)
    g[12] = Math.max(g[12] - dt, 0.0)
    if ((keys & 8) != 0 && g[12] <= 0.0) {
        let nx = wrap(g[7] + Math.cos(a) * 17.0, g[1])
        let ny = wrap(g[8] + Math.sin(a) * 17.0, g[2])
        fire(g, nx, ny, a, g[9] * 0.4, g[10] * 0.4, 1.0)
        g[12] = 0.19
    }
}

function move_saucer(g, dt) {
    if (g[19] == 0.0) {
        g[25] = g[25] - dt
        if (g[25] <= 0.0) {
            let from_left = rnd(g) < 0.5
            g[19] = 1.0
            g[20] = (from_left) ? 0.0 : g[1]
            g[21] = g[2] * (0.15 + rnd(g) * 0.7)
            g[22] = (from_left) ? 95.0 : -95.0
            g[23] = 0.0
            g[24] = 1.2
            signal(g, 32)
        }
        return
    }
    g[20] = g[20] + g[22] * dt
    g[21] = wrap(g[21] + g[23] * dt, g[2])
    if (rnd(g) < dt * 0.9) { g[23] = (rnd(g) - 0.5) * 130.0 }
    if (g[20] < -30.0 || g[20] > g[1] + 30.0) {
        g[19] = 0.0
        g[25] = 12.0 + rnd(g) * 10.0
        return
    }
    g[24] = g[24] - dt
    if (g[24] <= 0.0 && g[14] <= 0.0) {
        let dx = g[7] - g[20]
        let dy = g[8] - g[21]
        let d = Math.sqrt(dx * dx + dy * dy) + 1.0
        let miss = (rnd(g) - 0.5) * 0.7
        let ux = dx / d
        let uy = dy / d
        fire_at(g, ux, uy, miss)
        g[24] = 1.5
    }
}

function fire_at(g, ux, uy, miss) {
    let c = Math.cos(miss)
    let s = Math.sin(miss)
    let vx = (ux * c - uy * s) * 300.0
    let vy = (ux * s + uy * c) * 300.0
    fire(g, g[20], g[21], 0.0, vx - 300.0, vy, 2.0)
}

function kill_saucer(g, scored) {
    burst(g, g[20], g[21], 24, 190.0)
    g[19] = 0.0
    g[25] = 12.0 + rnd(g) * 10.0
    signal(g, 4)
    if (scored) { add_score(g, 300.0) }
}

function drift(g, dt) {
    let i = 0
    while (i < ROCK_N) {
        let r = ROCKS + i * 8
        if (g[r] > 0.0) {
            g[r + 1] = wrap(g[r + 1] + g[r + 3] * dt, g[1])
            g[r + 2] = wrap(g[r + 2] + g[r + 4] * dt, g[2])
            g[r + 5] = g[r + 5] + g[r + 6] * dt
        }
        i += 1
    }
    i = 0
    while (i < SHOT_N) {
        let b = SHOTS + i * 6
        if (g[b] > 0.0) {
            g[b] = g[b] - dt
            g[b + 1] = wrap(g[b + 1] + g[b + 3] * dt, g[1])
            g[b + 2] = wrap(g[b + 2] + g[b + 4] * dt, g[2])
        }
        i += 1
    }
    i = 0
    while (i < BIT_N) {
        let p = BITS + i * 6
        if (g[p] > 0.0) {
            g[p] = g[p] - dt
            g[p + 1] = g[p + 1] + g[p + 3] * dt
            g[p + 2] = g[p + 2] + g[p + 4] * dt
        }
        i += 1
    }
    g[17] = Math.max(g[17] - dt * 2.2, 0.0)
}

function rock_at(g, x, y, r) {
    let i = 0
    while (i < ROCK_N) {
        let k = ROCKS + i * 8
        if (g[k] > 0.0) {
            if (near(g, x, y, g[k + 1], g[k + 2], r + rock_radius(g[k]))) { return k }
        }
        i += 1
    }
    return STATE_LEN
}

function collide(g) {
    let i = 0
    while (i < SHOT_N) {
        let b = SHOTS + i * 6
        if (g[b] > 0.0) {
            let mine = g[b + 5] == 1.0
            let k = rock_at(g, g[b + 1], g[b + 2], 2.0)
            if (k < STATE_LEN) {
                g[b] = 0.0
                break_rock(g, k, mine)
            } else if (mine && g[19] > 0.0) {
                if (near(g, g[b + 1], g[b + 2], g[20], g[21], 20.0)) {
                    g[b] = 0.0
                    kill_saucer(g, true)
                }
            } else if (!mine && g[14] <= 0.0 && g[13] <= 0.0) {
                if (near(g, g[b + 1], g[b + 2], g[7], g[8], SHIP_R)) {
                    g[b] = 0.0
                    lose_ship(g)
                }
            }
        }
        i += 1
    }
    if (g[14] > 0.0 || g[13] > 0.0) { return }
    let hit = rock_at(g, g[7], g[8], SHIP_R - 3.0)
    if (hit < STATE_LEN) {
        break_rock(g, hit, true)
        lose_ship(g)
        return
    }
    if (g[19] > 0.0) {
        if (near(g, g[7], g[8], g[20], g[21], SHIP_R + 16.0)) {
            kill_saucer(g, true)
            lose_ship(g)
        }
    }
}

function rocks_left(g) {
    let n = 0
    let i = 0
    while (i < ROCK_N) {
        if (g[ROCKS + i * 8] > 0.0) { n += 1 }
        i += 1
    }
    return n
}

function rocks_init(g, w, h, seed) {
    if (g.length < STATE_LEN) { return }
    let i = 0
    while (i < STATE_LEN) {
        g[i] = 0.0
        i += 1
    }
    g[0] = (seed % 65537)
    g[1] = w
    g[2] = h
    place_ship(g)
    start_wave(g)
    g[15] = 0.0
}

function rocks_start(g) {
    if (g.length < STATE_LEN) { return }
    start_game(g)
}

function rocks_step(g, keys, aim, dt) {
    if (g.length < STATE_LEN) { return }
    drift(g, dt)
    if (g[6] != 1.0) { return }
    if (g[14] > 0.0) {
        g[14] = g[14] - dt
        if (g[14] <= 0.0) {
            if (g[4] <= 0.0) {
                g[6] = 2.0
                g[14] = 0.0
                g[19] = 0.0
                return
            }
            place_ship(g)
        }
    } else {
        fly(g, keys, aim, dt)
    }
    move_saucer(g, dt)
    collide(g)
    if (rocks_left(g) == 0) {
        g[16] = g[16] + dt
        if (g[16] > 1.4) { start_wave(g) }
    }
}
