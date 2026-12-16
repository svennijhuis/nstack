import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Integer> {
  public List<Integer> initialStates(){return List.of(0);}
  public List<ModelCheck.Step<Integer>> nextSteps(Integer n){return List.of(new ModelCheck.Step<>("add one", n+1));}
  public Map<String,Predicate<Integer>> rules(){return Map.of("BelowSeven", n -> n < 7);}
  public boolean withinBounds(Integer n){return n < Integer.getInteger("bound", 5);}
}
