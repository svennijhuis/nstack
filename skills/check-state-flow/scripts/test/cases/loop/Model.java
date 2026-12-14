import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<String> {
  public List<String> initialStates(){return List.of("cart");}
  public List<ModelCheck.Step<String>> nextSteps(String s){return switch(s){
    case "cart" -> List.of(new ModelCheck.Step<>("pay", "card"), new ModelCheck.Step<>("pay later", "trap"));
    case "card" -> List.of(new ModelCheck.Step<>("the bank says yes", "paid"));
    case "trap" -> List.of(new ModelCheck.Step<>("retry", "trap2"));
    case "trap2" -> List.of(new ModelCheck.Step<>("retry", "trap"));
    default -> List.of();};}
  public Map<String,Predicate<String>> rules(){return Map.of();}
  public boolean isFinished(String s){return s.equals("paid");}
}
