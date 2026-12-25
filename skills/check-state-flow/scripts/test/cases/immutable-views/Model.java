import java.util.*; import java.util.function.Predicate;
public class Model implements ModelCheck.Spec<Model.S> {
  record S(int n, List<Integer> rev, Set<String> keys, List<Integer> copies, List<Integer> listed) {}
  public List<S> initialStates(){return List.of(new S(0, List.of(1, 2).subList(0, 2), Map.of("a", 1).keySet(), Collections.nCopies(2, 0), List.of(3)));}
  public List<ModelCheck.Step<S>> nextSteps(S s){return s.n() < 1 ? List.of(new ModelCheck.Step<>("go", new S(1, s.rev(), s.keys(), s.copies(), new ArrayList<>(s.listed())))) : List.of();}
  public Map<String,Predicate<S>> rules(){return Map.of();}
  public boolean isFinished(S s){return s.n() == 1;}
}
