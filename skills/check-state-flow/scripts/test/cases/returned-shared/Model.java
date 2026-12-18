import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int step, List<Integer> writes) {}
  private final List<Integer> builder = new ArrayList<>();
  public List<S> initialStates(){return List.of(new S(0, List.of()));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 2) return List.of();
    builder.add(s.step());
    return List.of(new ModelCheck.Step<>("write", new S(s.step() + 1, builder)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.step() == 2;}
}
