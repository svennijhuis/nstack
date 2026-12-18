import java.util.*; import java.util.function.Predicate;
// Balance goes negative for one step on the only way to the happy end (a transient break), and a bounded wide part blows the limit.
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int phase, int balance, int x, int y, int lost) {}
  public List<S> initialStates(){return List.of(new S(0,10,0,0,0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out = new ArrayList<>();
    if (s.x() < 299) out.add(new ModelCheck.Step<>("x", new S(s.phase(), s.balance(), s.x()+1, s.y(), s.lost())));
    if (s.y() < 299) out.add(new ModelCheck.Step<>("y", new S(s.phase(), s.balance(), s.x(), s.y()+1, s.lost())));
    if (s.phase()==0) out.add(new ModelCheck.Step<>("debit first", new S(1, s.balance()-20, s.x(), s.y(), s.lost())));
    if (s.phase()==1) out.add(new ModelCheck.Step<>("credit", new S(2, s.balance()+20, s.x(), s.y(), s.lost())));
    if (s.phase()==2 && s.x()==299) out.add(new ModelCheck.Step<>("crash loses the write", new S(3, s.balance(), s.x(), s.y(), 1)));
    return out;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("NeverNegative", s -> s.balance() >= 0, "NoLostWrite", s -> s.lost()==0);}
  public Map<String,Predicate<S>> mustReach(){return Map.of("Settled", s -> s.phase()>=2);}
  public String chartLabel(S s){return "phase " + s.phase();}
  public boolean isFinished(S s){return s.phase()>=2;}
}
