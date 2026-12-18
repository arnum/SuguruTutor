// The Java side of the parity test (tools/grade/parity.js, 15 Dec. 2026). parity.js compiles it with java/src into a
// temporary folder; it is not part of the booklet. It reads one request per line and answers each on one line:
//   gen R C target seed maxRegion budgetMs   ->  region givens level        (SuguruEngine.generate)
//   grade R C region givens                  ->  value np | L,T,mem,len,opts,multi,trial,built,partial,repeat,effort ; …
//   rate R C region givens maxL              ->  solved level uses           (SuguruTutor.rate: uses per method)
// region and givens are comma-separated numbers; "null" where there is no answer.
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

public final class Parity {
    static String join(int[] a) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < a.length; i++) sb.append(i > 0 ? "," : "").append(a[i]);
        return sb.toString();
    }
    static int[] parse(String s) {
        String[] p = s.split(",");
        int[] a = new int[p.length];
        for (int i = 0; i < p.length; i++) a[i] = Integer.parseInt(p[i]);
        return a;
    }
    static String d1(double x) { return String.format(Locale.ROOT, "%.1f", x); }

    public static void main(String[] args) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        PrintStream out = new PrintStream(System.out, true, "UTF-8");
        for (String line; (line = in.readLine()) != null; ) {
            String[] w = line.trim().split(" ");
            if (w.length < 3) continue;
            int R = Integer.parseInt(w[1]), C = Integer.parseInt(w[2]);
            if (w[0].equals("gen")) {
                SuguruEngine.Puzzle p = SuguruEngine.generate(R, C, Integer.parseInt(w[3]), Long.parseLong(w[4]), Long.parseLong(w[6]), Integer.parseInt(w[5]));
                out.println(join(p.region) + " " + join(p.givens) + " " + p.rating.level);
                continue;
            }
            int[] region = parse(w[3]), givens = parse(w[4]);
            SuguruTutor tu = new SuguruTutor(new SuguruEngine.Geometry(R, C), region);
            if (w[0].equals("rate")) {
                SuguruEngine.Rating r = tu.rate(givens, Integer.parseInt(w[5]));
                out.println(r.solved + " " + r.level + " " + join(r.uses));
                continue;
            }
            List<SuguruGrade.Step> st = SuguruGrade.solveProfile(tu, givens);
            if (st == null) { out.println("null"); continue; }
            SuguruGrade.Grade g = SuguruGrade.gradeFromSteps(st);
            StringBuilder sb = new StringBuilder(d1(g.value) + " " + d1(g.np.value) + " |");
            for (int i = 0; i < st.size(); i++) {
                SuguruGrade.Step s = st.get(i);
                sb.append(i > 0 ? ";" : " ").append(s.L).append(',').append(s.T).append(',').append(s.mem).append(',').append(s.len).append(',').append(s.opts)
                    .append(',').append(s.multi).append(',').append(s.trial).append(',').append(s.built).append(',').append(s.partial).append(',').append(s.repeat)
                    .append(',').append(d1(g.series[i]));
            }
            out.println(sb);
        }
    }
}
