import java.util.*; import java.util.function.Predicate;
// int[] inside an Optional, shared and changed in place.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(Optional<int[]> slots, int step) {}
  public List<S> initialStates(){return List.of(new S(Optional.of(new int[]{0}),0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 2) return List.of();
    s.slots().get()[0]++;
    return List.of(new ModelCheck.Step<>("client takes slot 0", new S(s.slots(), s.step()+1)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("SlotTakenOnce", s -> s.slots().get()[0] <= 1);}
  public boolean isFinished(S s){return s.step() >= 2;}
}
