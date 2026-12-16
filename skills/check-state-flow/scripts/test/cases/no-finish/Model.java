import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  public List<String> initialStates(){return List.of("trying");}
  public List<ModelCheck.Step<String>> nextSteps(String s){return List.of(new ModelCheck.Step<>("retry", "trying"));}
  public Map<String,Predicate<String>> rules(){return Map.of();}
}
