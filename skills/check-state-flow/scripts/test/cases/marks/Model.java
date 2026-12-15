import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  public record S(String status, boolean chargedTwice) {}
  public List<S> initialStates(){return List.of(new S("cart", false));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    return switch (s.status()) {
      case "cart" -> List.of(new ModelCheck.Step<>("pay", new S("paid", false)), new ModelCheck.Step<>("pay twice", new S("paid", true)));
      case "paid" -> List.of(new ModelCheck.Step<>("ship", new S("shipped", s.chargedTwice())));
      default -> List.of();
    };
  }
  public Map<String,Predicate<S>> rules(){return Map.of("OneCharge", s -> !s.chargedTwice());}
  public boolean isFinished(S s){return s.status().equals("shipped");}
  public String chartLabel(S s){return s.status();}
}
