import java.util.*; import java.util.function.Predicate;
// Domain-style entity: immutable, equals/hashCode on id only (JPA habit). Payment can be charged twice.
public class Model implements ModelCheck.Spec<Model.S> {
  static final class Order {
    final int id; final int charges; final boolean done;
    Order(int id, int charges, boolean done){this.id=id;this.charges=charges;this.done=done;}
    @Override public boolean equals(Object o){return o instanceof Order x && x.id==id;}
    @Override public int hashCode(){return id;}
    @Override public String toString(){return "Order#"+id+"(charges="+charges+",done="+done+")";}
  }
  record S(Order order, int inFlight) {}
  public List<S> initialStates(){return List.of(new S(new Order(1,0,false),0));}
  public List<ModelCheck.Step<S>> nextSteps(S s){
    List<ModelCheck.Step<S>> out = new ArrayList<>();
    Order o = s.order();
    if (!o.done && s.inFlight() < 2) out.add(new ModelCheck.Step<>("client sends charge", new S(o, s.inFlight()+1)));
    if (s.inFlight() > 0) out.add(new ModelCheck.Step<>("bank charges", new S(new Order(o.id, o.charges+1, true), s.inFlight()-1)));
    return out;
  }
  public Map<String,Predicate<S>> rules(){return Map.of("ChargedAtMostOnce", s -> s.order().charges <= 1);}
  public boolean isFinished(S s){return s.inFlight()==0;}
}
