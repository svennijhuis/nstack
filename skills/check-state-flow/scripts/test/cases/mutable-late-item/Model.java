import java.util.*; import java.util.function.Predicate;
// Four accounts in List.of; the 4th holds an ArrayList that two next states share (one builder, one call).
public class Model implements ModelCheck.Spec<Model.S> {
  record Account(String name, List<String> ledger) {}
  record S(List<Account> accounts, int step) {}
  public List<S> initialStates(){
    return List.of(new S(List.of(new Account("a",List.of()),new Account("b",List.of()),new Account("c",List.of()),new Account("d",new ArrayList<>())),0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    if (s.step() >= 1) return List.of();
    List<String> led = new ArrayList<>(s.accounts().get(3).ledger());
    led.add("refund");
    S refund = new S(List.of(s.accounts().get(0),s.accounts().get(1),s.accounts().get(2),new Account("d",led)), 1);
    led.add(0,"charge");
    S chargeThenRefund = new S(List.of(s.accounts().get(0),s.accounts().get(1),s.accounts().get(2),new Account("d",led)), 1);
    return List.of(new ModelCheck.Step<>("refund", refund), new ModelCheck.Step<>("charge and refund", chargeThenRefund));
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NoRefundWithoutCharge", s -> !s.accounts().get(3).ledger().equals(List.of("refund")));}
  public boolean isFinished(S s){return s.step() >= 1;}
}
