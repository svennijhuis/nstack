import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<List<Boolean>> {
  public List<List<Boolean>> initialStates(){return List.of(Collections.nCopies(10, false).stream().toList());}
  public List<ModelCheck.Step<List<Boolean>>> nextSteps(List<Boolean> s){
    List<ModelCheck.Step<List<Boolean>>> steps = new ArrayList<>();
    for (int i = 0; i < s.size(); i++) { List<Boolean> n = new ArrayList<>(s); n.set(i, !s.get(i)); steps.add(new ModelCheck.Step<>("flip " + i, List.copyOf(n))); }
    return steps;
  }
  public Map<String,Predicate<List<Boolean>>> rules(){return Map.of("FirstOff", s -> !s.get(0));}
  public boolean isFinished(List<Boolean> s){return true;}
}
