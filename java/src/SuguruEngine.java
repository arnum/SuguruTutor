import java.util.*;

/**
 * Suguru engine: region generator, backtracking solver and generation towards a target level (with the tutor's ladder,
 * SuguruTutor.rate, as the app since 28 Nov. 2026; the engine's own rater went on 15 Dec. 2026).
 *
 * A faithful port of the engine in the web version: the same algorithms and the same random generator (mulberry32),
 * so the same seed gives the same puzzle in Java and in the browser.
 *
 * Rules: a region of n cells holds the numbers 1..n; equal numbers may not touch (not even diagonally).
 */
public final class SuguruEngine {

    public static final int MAX_VALUE = 6;

    private static final int[][] TARGET_SIZES = new int[7][];
    static {
        TARGET_SIZES[4] = new int[]{2, 3, 3, 4, 4, 4, 4};
        TARGET_SIZES[5] = new int[]{2, 3, 3, 4, 4, 4, 5, 5, 5, 5};
        TARGET_SIZES[6] = new int[]{2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6};
    }

    private SuguruEngine() {}

    // =================================================================== helpers

    /** mulberry32 – identical to the JavaScript version. */
    public static final class Rand {
        private int a;
        public Rand(long seed) { this.a = (int) seed; }
        public double next() {
            a = a + 0x6D2B79F5;
            int t = (a ^ (a >>> 15)) * (1 | a);
            t = (t + ((t ^ (t >>> 7)) * (61 | t))) ^ t;
            return ((t ^ (t >>> 14)) & 0xFFFFFFFFL) / 4294967296.0;
        }
        public int nextInt(int k) { return (int) Math.floor(next() * k); }
    }

    static int popcount(int x) { return Integer.bitCount(x); }
    static int ctz(int x) { return Integer.numberOfTrailingZeros(x); }

    public static final class Geometry {
        public final int rows, cols, n;
        public final int[][] ortho, king;
        public Geometry(int rows, int cols) {
            this.rows = rows; this.cols = cols; this.n = rows * cols;
            ortho = new int[n][]; king = new int[n][];
            for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
                List<Integer> o = new ArrayList<>(), k = new ArrayList<>();
                for (int dr = -1; dr <= 1; dr++) for (int dc = -1; dc <= 1; dc++) {
                    if (dr == 0 && dc == 0) continue;
                    int rr = r + dr, cc = c + dc;
                    if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
                    k.add(rr * cols + cc);
                    if (dr == 0 || dc == 0) o.add(rr * cols + cc);
                }
                ortho[r * cols + c] = toArray(o);
                king[r * cols + c] = toArray(k);
            }
        }
    }

    static int[] toArray(List<Integer> l) {
        int[] a = new int[l.size()];
        for (int i = 0; i < a.length; i++) a[i] = l.get(i);
        return a;
    }

    static int[][] buildRegions(int n, int[] region) {
        int nr = 0;
        for (int r : region) nr = Math.max(nr, r + 1);
        List<List<Integer>> l = new ArrayList<>();
        for (int i = 0; i < nr; i++) l.add(new ArrayList<>());
        for (int c = 0; c < n; c++) l.get(region[c]).add(c);
        int[][] out = new int[nr][];
        for (int i = 0; i < nr; i++) out[i] = toArray(l.get(i));
        return out;
    }

    // =================================================================== regions

    static final class RegionMaker {
        final Geometry G; final Rand rand; final int maxRegion; final int[] sizes;
        RegionMaker(Geometry G, Rand rand, int maxRegion) {
            this.G = G; this.rand = rand; this.maxRegion = maxRegion;
            this.sizes = TARGET_SIZES[maxRegion] != null ? TARGET_SIZES[maxRegion] : TARGET_SIZES[5];
        }
        int[] shuffled() {
            int n = G.n;
            int[] a = new int[n];
            for (int i = 0; i < n; i++) a[i] = i;
            for (int i = n - 1; i > 0; i--) { int j = rand.nextInt(i + 1); int t = a[i]; a[i] = a[j]; a[j] = t; }
            return a;
        }
        int grow(int[] reg, int nextId) {
            for (int start : shuffled()) {
                if (reg[start] != -1) continue;
                int target = sizes[rand.nextInt(sizes.length)];
                List<Integer> cells = new ArrayList<>();
                cells.add(start); reg[start] = nextId;
                while (cells.size() < target) {
                    List<Integer> frontier = new ArrayList<>();
                    for (int c : cells) for (int nb : G.ortho[c]) if (reg[nb] == -1) frontier.add(nb);
                    if (frontier.isEmpty()) break;
                    int pick = frontier.get(rand.nextInt(frontier.size()));
                    reg[pick] = nextId; cells.add(pick);
                }
                nextId++;
            }
            return nextId;
        }
        int[] sizesOf(int[] reg, int numIds) { int[] s = new int[numIds]; for (int r : reg) s[r]++; return s; }
        void mergeSingletons(int[] reg, int numIds) {
            boolean changed = true;
            while (changed) {
                changed = false;
                int[] size = sizesOf(reg, numIds);
                for (int c : shuffled()) {
                    if (size[reg[c]] != 1) continue;
                    int best = -1;
                    for (int nb : G.ortho[c]) {
                        int r = reg[nb];
                        if (r != reg[c] && size[r] < maxRegion && (best == -1 || size[r] < size[best])) best = r;
                    }
                    if (best != -1) { size[reg[c]]--; reg[c] = best; size[best]++; changed = true; }
                }
            }
        }
        boolean windowSolvable(int[] reg, int[] size, int r0, int c0, int h, int w) {
            int cols = G.cols;
            int[] cells = new int[h * w];
            for (int i = 0; i < h * w; i++) cells[i] = (r0 + i / w) * cols + c0 + (i % w);
            return windowRec(reg, size, cells, new int[cells.length], 0);
        }
        boolean windowRec(int[] reg, int[] size, int[] cells, int[] vals, int i) {
            if (i == cells.length) return true;
            int cols = G.cols, c = cells[i];
            for (int v = 1; v <= size[reg[c]]; v++) {
                boolean ok = true;
                for (int j = 0; j < i && ok; j++) {
                    if (vals[j] != v) continue;
                    int o = cells[j];
                    boolean touching = Math.abs(o / cols - c / cols) <= 1 && Math.abs(o % cols - c % cols) <= 1;
                    if (touching || reg[o] == reg[c]) ok = false;
                }
                if (ok) { vals[i] = v; if (windowRec(reg, size, cells, vals, i + 1)) return true; }
            }
            vals[i] = 0;
            return false;
        }
        int[] relabel(int[] reg) {
            Map<Integer, Integer> map = new HashMap<>();
            int[] out = new int[G.n];
            for (int c = 0; c < G.n; c++) { if (!map.containsKey(reg[c])) map.put(reg[c], map.size()); out[c] = map.get(reg[c]); }
            return out;
        }
        /** Partition with local repair: 2x2 blocks (Hall) and 3x3 windows solved in isolation. */
        int[] generate() {
            int rows = G.rows, cols = G.cols, n = G.n;
            int[] reg = new int[n];
            Arrays.fill(reg, -1);
            int nextId = grow(reg, 0);
            for (int iter = 0; iter < 10000; iter++) {
                mergeSingletons(reg, nextId);
                Set<Integer> dissolve = new HashSet<>();
                int[] size = sizesOf(reg, nextId);
                for (int r = 0; r + 1 < rows; r++) for (int c = 0; c + 1 < cols; c++) {
                    int[] cs = {r * cols + c, r * cols + c + 1, (r + 1) * cols + c, (r + 1) * cols + c + 1};
                    int[] s = new int[4];
                    for (int i = 0; i < 4; i++) s[i] = size[reg[cs[i]]];
                    Arrays.sort(s);
                    boolean bad = false;
                    for (int k = 0; k < 4; k++) if (s[k] < k + 1) bad = true;
                    if (bad) for (int x : cs) dissolve.add(reg[x]);
                }
                if (dissolve.isEmpty()) {
                    for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
                        int h = Math.min(3, rows - r), w = Math.min(3, cols - c);
                        if (h < 2 || w < 2) continue;
                        if (!windowSolvable(reg, size, r, c, h, w))
                            for (int dr = 0; dr < h; dr++) for (int dc = 0; dc < w; dc++) dissolve.add(reg[(r + dr) * cols + c + dc]);
                    }
                }
                if (dissolve.isEmpty()) return relabel(reg);
                for (int c = 0; c < n; c++) if (dissolve.contains(reg[c])) reg[c] = -1;
                nextId = grow(reg, nextId);
            }
            return relabel(reg);
        }
    }

    // =================================================================== backtracking solver

    public static final class Solver {
        private static final class Limit extends RuntimeException { Limit() { super(null, null, false, false); } }
        final int n; final int[][] regionCells; final int[] regionSize; final int[][] peers;
        long nodes, nodeLimit; Rand order; int[] first;

        public Solver(Geometry G, int[] region) {
            n = G.n;
            regionCells = buildRegions(n, region);
            regionSize = new int[n];
            peers = new int[n][];
            for (int c = 0; c < n; c++) {
                regionSize[c] = regionCells[region[c]].length;
                LinkedHashSet<Integer> s = new LinkedHashSet<>();
                for (int k : G.king[c]) s.add(k);
                for (int k : regionCells[region[c]]) if (k != c) s.add(k);
                peers[c] = toArray(new ArrayList<>(s));
            }
        }
        boolean place(int[] dom, int[] val, int c, int v) {
            int bit = 1 << v;
            if ((dom[c] & bit) == 0) return false;
            val[c] = v; dom[c] = bit;
            for (int p : peers[c]) if ((dom[p] & bit) != 0) { dom[p] &= ~bit; if (dom[p] == 0) return false; }
            return true;
        }
        boolean propagate(int[] dom, int[] val) {
            boolean changed = true;
            while (changed) {
                changed = false;
                for (int c = 0; c < n; c++) {
                    if (val[c] != 0) continue;
                    int d = dom[c];
                    if (d == 0) return false;
                    if ((d & (d - 1)) == 0) { if (!place(dom, val, c, ctz(d))) return false; changed = true; }
                }
                for (int[] cells : regionCells) {
                    for (int v = 1; v <= cells.length; v++) {
                        int bit = 1 << v, count = 0, where = -1; boolean placed = false;
                        for (int c : cells) {
                            if (val[c] == v) { placed = true; break; }
                            if (val[c] == 0 && (dom[c] & bit) != 0) { count++; where = c; }
                        }
                        if (placed) continue;
                        if (count == 0) return false;
                        if (count == 1) { if (!place(dom, val, where, v)) return false; changed = true; }
                    }
                }
            }
            return true;
        }
        int search(int[] dom, int[] val, int limit) {
            if (++nodes > nodeLimit) throw new Limit();
            if (!propagate(dom, val)) return 0;
            int best = -1, bestCount = 99;
            for (int c = 0; c < n; c++) if (val[c] == 0) { int k = popcount(dom[c]); if (k < bestCount) { best = c; bestCount = k; } }
            if (best == -1) { if (first == null) first = val.clone(); return 1; }
            List<Integer> values = new ArrayList<>();
            for (int v = 1; v <= MAX_VALUE; v++) if ((dom[best] & (1 << v)) != 0) values.add(v);
            if (order != null) for (int i = values.size() - 1; i > 0; i--) {
                int j = (int) Math.floor(order.next() * (i + 1));
                int t = values.get(i); values.set(i, values.get(j)); values.set(j, t);
            }
            int total = 0;
            for (int v : values) {
                int[] d2 = dom.clone(), v2 = val.clone();
                if (place(d2, v2, best, v)) { total += search(d2, v2, limit - total); if (total >= limit) return total; }
            }
            return total;
        }
        /** Number of solutions (cut off at limit); -1 if the node limit is reached. */
        public int count(int[] givens, int limit, long nl, Rand rnd) {
            nodes = 0; nodeLimit = nl; order = rnd; first = null;
            int[] dom = new int[n], val = new int[n];
            for (int c = 0; c < n; c++) dom[c] = (1 << (regionSize[c] + 1)) - 2;
            for (int c = 0; c < n; c++) if (givens[c] != 0 && !place(dom, val, c, givens[c])) return 0;
            try { return search(dom, val, limit); } catch (Limit e) { return -1; }
        }
        public int[] randomSolution(Rand rnd, long limit) {
            return count(new int[n], 1, limit, rnd) == 1 ? first : null;
        }
    }

    // =================================================================== the ladder's answer

    /** What the tutor's ladder (SuguruTutor.rate, as rate in tutor.js) says of a board: the hardest unit it needs (GUESS
     *  if the ladder cannot solve it), and its moves per method (the technique table's method numbers). */
    public static final class Rating {
        public final int level; public final boolean solved; public final int[] uses;
        Rating(int level, boolean solved, int[] uses) { this.level = level; this.solved = solved; this.uses = uses; }
    }

    // =================================================================== generation

    public static final class Puzzle {
        public final int rows, cols, maxRegion; public final long seed;
        public final int[] region, solution, givens;
        public final Rating rating; public int target; public final int tries;
        public SuguruGrade.Grade grade; // set by SuguruGrade
        Puzzle(int rows, int cols, int[] region, int[] solution, int[] givens, Rating rating, int target, long seed, int tries, int maxRegion) {
            this.rows = rows; this.cols = cols; this.region = region; this.solution = solution; this.givens = givens;
            this.rating = rating; this.target = target; this.seed = seed; this.tries = tries; this.maxRegion = maxRegion;
        }
        public int clueCount() { int k = 0; for (int g : givens) if (g != 0) k++; return k; }
    }

    /** Generate a puzzle at the target level (or the nearest within the time budget). */
    public static Puzzle generate(int rows, int cols, int target, long seed, long budgetMs, int maxRegion) {
        long t0 = System.currentTimeMillis();
        Geometry G = new Geometry(rows, cols);
        Rand rand = new Rand(seed);
        RegionMaker maker = new RegionMaker(G, rand, maxRegion);
        Puzzle best = null;
        int bestDist = Integer.MAX_VALUE, tries = 0;
        while (true) {
            int[] region, solution;
            Solver solver;
            do {
                region = maker.generate();
                solver = new Solver(G, region);
                solution = solver.randomSolution(rand, 5000);
            } while (solution == null);
            SuguruTutor rater = new SuguruTutor(G, region); // its ladder, as the app's generator
            for (int o = 0; o < 4; o++) {
                tries++;
                int[] givens = solution.clone();
                for (int c : maker.shuffled()) {
                    int saved = givens[c]; givens[c] = 0;
                    if (!rater.rate(givens, target).solved) givens[c] = saved;
                }
                Rating rating = rater.rate(givens, SuguruGrade.last());
                int dist = Math.abs(SuguruGrade.rank(rating.level) - SuguruGrade.rank(target));
                if (dist < bestDist) {
                    bestDist = dist;
                    best = new Puzzle(rows, cols, region, solution, givens, rating, target, seed, tries, maxRegion);
                }
                if (dist == 0 || System.currentTimeMillis() - t0 > budgetMs) return best;
            }
        }
    }

    // =================================================================== console

    public static String ascii(Puzzle p, boolean showSolution) {
        int[] v = showSolution ? p.solution : p.givens;
        StringBuilder sb = new StringBuilder();
        for (int r = 0; r < p.rows; r++) {
            for (int c = 0; c < p.cols; c++) {
                boolean wall = r == 0 || p.region[(r - 1) * p.cols + c] != p.region[r * p.cols + c];
                sb.append('+').append(wall ? "---" : "   ");
            }
            sb.append("+\n");
            for (int c = 0; c < p.cols; c++) {
                boolean wall = c == 0 || p.region[r * p.cols + c - 1] != p.region[r * p.cols + c];
                int x = v[r * p.cols + c];
                sb.append(wall ? '|' : ' ').append(' ').append(x == 0 ? '.' : (char) ('0' + x)).append(' ');
            }
            sb.append("|\n");
        }
        for (int c = 0; c < p.cols; c++) sb.append("+---");
        return sb.append("+\n").toString();
    }


    /**
     * Makes sure æ, ø and å show correctly in the terminal: use the console's character set
     * (on Windows the Java launcher sets sun.stdout.encoding, e.g. cp850).
     */
    static void fixConsoleEncoding() {
        String enc = System.getProperty("stdout.encoding");
        if (enc == null) enc = System.getProperty("sun.stdout.encoding");
        if (enc == null) return;
        try {
            System.setOut(new java.io.PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.out), true, enc));
        } catch (java.io.UnsupportedEncodingException ignored) { /* keep the default */ }
    }

    /** java SuguruEngine [rows] [columns] [level 1-12] [max region size 4-6] [seed] */
    public static void main(String[] args) {
        fixConsoleEncoding();
        int rows = args.length > 0 ? Integer.parseInt(args[0]) : 6;
        int cols = args.length > 1 ? Integer.parseInt(args[1]) : 6;
        int level = args.length > 2 ? Integer.parseInt(args[2]) : 5;
        int maxRegion = args.length > 3 ? Integer.parseInt(args[3]) : 5;
        long seed = args.length > 4 ? Long.parseLong(args[4]) : (long) (Math.random() * 1e9);
        long t0 = System.currentTimeMillis();
        Puzzle p = generate(rows, cols, level, seed, 20000, maxRegion);
        SuguruGrade.attach(p);
        System.out.printf("Suguru %dx%d · max %d · seed %d · %d ms%n", cols, rows, maxRegion, seed, System.currentTimeMillis() - t0);
        System.out.println(SuguruGrade.describe(p));
        System.out.println(ascii(p, false));
        System.out.println(ascii(p, true));
    }
}
