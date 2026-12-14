import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  public List<String> initialStates(){return List.of("pending");}
  public List<ModelCheck.Step<String>> nextSteps(String s){return s.equals("pending") ? List.of(new ModelCheck.Step<>("pay", "paid"), new ModelCheck.Step<>("charge fails", "past_due")) : List.of();}
  public Map<String,Predicate<String>> rules(){return Map.of();}
  public boolean isFinished(String s){return s.equals("paid");}
}
