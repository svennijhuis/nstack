import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Integer> {
  private int calls = 0;
  public List<Integer> initialStates(){return List.of(0);}
  public List<ModelCheck.Step<Integer>> nextSteps(Integer n){
    if (n >= 2) return List.of();
    List<ModelCheck.Step<Integer>> steps = new ArrayList<>(List.of(new ModelCheck.Step<>("a", n + 1), new ModelCheck.Step<>("b", n + 2)));
    if (calls++ % 2 == 1) Collections.reverse(steps);
    return steps;
  }
  public Map<String,Predicate<Integer>> rules(){return Map.of();}
  public boolean isFinished(Integer n){return n >= 2;}
}
