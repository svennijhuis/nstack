import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  public List<String> initialStates(){return List.of("no charges");}
  public List<ModelCheck.Step<String>> nextSteps(String s){
    if (!s.equals("no charges")) return List.of();
    return List.of(new ModelCheck.Step<>("Alice inserts request R again", "two charges for request R"), new ModelCheck.Step<>("other write", "elsewhere"));
  }
  public Map<String,Predicate<String>> rules(){return Map.of("SafeRetry", s -> !s.equals("two charges for request R"));}
  public boolean isFinished(String s){return s.equals("no charges");}
  public String chartLabel(String s){return s;}
  public Map<String,Predicate<String>> mustReach(){return Map.of("ChargedTwice", s -> s.equals("two charges for request R"));}
}
