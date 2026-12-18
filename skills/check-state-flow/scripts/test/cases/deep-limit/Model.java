import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Integer> {
  public List<Integer> initialStates(){return List.of(0);}
  public List<ModelCheck.Step<Integer>> nextSteps(Integer n){return List.of(new ModelCheck.Step<>("retry", n + 1));}
  public Map<String,Predicate<Integer>> rules(){return Map.of();}
  public boolean isFinished(Integer n){return false;}
}
