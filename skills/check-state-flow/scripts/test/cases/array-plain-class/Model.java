import java.util.*; import java.util.function.Predicate;
// A plain final class with equals/hashCode over an int[] (Arrays.equals): legal, but the array is shared and changed in place in one call.
public class Model implements ModelCheck.Spec<Model.S> {
  static final class Seats { final int[] taken; Seats(int[] t){taken=t;}
    public boolean equals(Object o){return o instanceof Seats x && Arrays.equals(x.taken,taken);}
    public int hashCode(){return Arrays.hashCode(taken);} public String toString(){return Arrays.toString(taken);} }
  record S(Seats seats, int step) {}
  public List<S> initialStates(){return List.of(new S(new Seats(new int[]{0,0}),0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 1) return List.of();
    int[] t = s.seats().taken.clone();
    t[0] = 2; S both = new S(new Seats(t), 1);      // overbooked seat 0
    t[0] = 1; S one = new S(new Seats(t), 1);
    return List.of(new ModelCheck.Step<>("two clients book seat 0", both), new ModelCheck.Step<>("one client books seat 0", one));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NoDoubleBooking", s -> s.seats().taken[0] <= 1);}
  public boolean isFinished(S s){return s.step() >= 1;}
}
