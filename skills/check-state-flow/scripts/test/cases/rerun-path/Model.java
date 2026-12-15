import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  public record S(String kind, int n) {}
  public List<S> initialStates(){return List.of(new S("start", 0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> steps = new ArrayList<>();
    switch (s.kind()) {
      case "start" -> {
        steps.add(new ModelCheck.Step<>("hit bug", new S("bug", 0)));
        steps.add(new ModelCheck.Step<>("go safe", new S("safe", 0)));
        steps.add(new ModelCheck.Step<>("pad", new S("pad", 1)));
      }
      case "bug" -> {
        steps.add(new ModelCheck.Step<>("cross", new S("bridge", 0)));
        if (s.n() < 30) steps.add(new ModelCheck.Step<>("grow", new S("bug", s.n() + 1)));
      }
      case "bridge" -> {
        steps.add(new ModelCheck.Step<>("second charge for request R", new S("charge", 0)));
        steps.add(new ModelCheck.Step<>("refund", new S("refunded", 0)));
      }
      case "safe" -> steps.add(new ModelCheck.Step<>("long way", new S("mid", 0)));
      case "mid" -> steps.add(new ModelCheck.Step<>("further", new S("mid2", 0)));
      case "mid2" -> steps.add(new ModelCheck.Step<>("arrive", new S("charge", 0)));
      case "pad" -> { if (s.n() < 45) steps.add(new ModelCheck.Step<>("pad on", new S("pad", s.n() + 1))); }
      default -> {}
    }
    return steps;
  }
  public Map<String,Predicate<S>> rules(){
    Map<String,Predicate<S>> rules = new LinkedHashMap<>();
    rules.put("NoBug", s -> !s.kind().equals("bug"));
    rules.put("SafeRetry", s -> !s.kind().equals("charge"));
    return rules;
  }
  public boolean isFinished(S s){return true;}
  public String chartLabel(S s){
    return switch (s.kind()) {
      case "start" -> "Start";
      case "bug" -> "Bug";
      case "bridge" -> "Bridge";
      case "charge" -> "Two charges for request R";
      case "refunded" -> "Refunded";
      case "safe" -> "Safe lane";
      case "mid" -> "Mid";
      case "mid2" -> "Mid two";
      case "pad" -> "Pad " + s.n();
      default -> s.kind();
    };
  }
  public Map<String,Predicate<S>> mustReach(){return Map.of("Refunded", s -> s.kind().equals("refunded"));}
}
