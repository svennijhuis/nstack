import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  public List<String> initialStates(){return List.of("a");}
  public List<ModelCheck.Step<String>> nextSteps(String s){return s.equals("a") ? List.of(new ModelCheck.Step<>("press \"pay\" #1", "b")) : List.of();}
  public Map<String,Predicate<String>> rules(){return Map.of();}
  public boolean isFinished(String s){return s.equals("b");}
  public String chartLabel(String s){return s.equals("a") ? "order \"A\" #7; 50%" : "done";}
}
