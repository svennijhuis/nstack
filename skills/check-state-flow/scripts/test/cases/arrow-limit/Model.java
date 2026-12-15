import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Integer> {
  public List<Integer> initialStates(){return List.of(0);}
  public List<ModelCheck.Step<Integer>> nextSteps(Integer s){
    List<ModelCheck.Step<Integer>> steps = new ArrayList<>();
    for (int j = 0; j < 12; j++) { if (j != s && s != 11) { steps.add(new ModelCheck.Step<>("go " + j, j)); } }
    return steps;
  }
  public Map<String,Predicate<Integer>> rules(){return Map.of("NeverEleven", s -> s != 11);}
  public boolean isFinished(Integer s){return true;}
  public String chartLabel(Integer s){return "box " + s;}
}
