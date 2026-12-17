import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(String st, int tries) {}
  public List<S> initialStates(){return List.of(new S("cart",0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    return switch(s.st()){
      case "cart" -> List.of(new ModelCheck.Step<>("you press pay", new S("card",0)));
      case "card" -> List.of(new ModelCheck.Step<>("the bank asks", new S("3ds",s.tries())));
      case "3ds" -> s.tries()>=2 ? List.of(new ModelCheck.Step<>("retry", new S("card",s.tries())))
                                 : List.of(new ModelCheck.Step<>("retry", new S("card",s.tries()+1)), new ModelCheck.Step<>("the bank says yes", new S("paid",0)));
      default -> List.of();};}
  public Map<String,Predicate<S>> rules(){return Map.of("TriesAtMostFive", s -> s.tries() <= 5);}
  public boolean isFinished(S s){return s.st().equals("paid");}
  public String chartLabel(S s){return switch(s.st()){case "cart"->"Cart"; case "card"->"card check"; case "3ds"->"3-D Secure"; default->"Paid";};}
  public List<String> chartParents(S s){return s.st().equals("card")||s.st().equals("3ds") ? List.of("Paying") : List.of();}
  public boolean withinBounds(S s){return s.tries() < 100;}
  public String chartTitle(){return "Pay with 3-D Secure";}
}
