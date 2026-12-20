import java.util.*; import java.util.function.Predicate;
final class Ledger { static int fee(int amount){ return 100 / amount; } }
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int amount) {}
  public List<S> initialStates(){return List.of(new S(2));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.amount() < 0) return List.of();
    return List.of(new ModelCheck.Step<>("refund", new S(s.amount()-1)));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("FeeSmall", s -> Ledger.fee(s.amount()) < 1000);}
  public boolean isFinished(S s){return s.amount()<0;}
}
