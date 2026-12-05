#include "../firmware/components/wren_recliner/motion.h"

#include <cassert>
#include <cstring>

using wren::Direction;
using wren::Motion;
using wren::Owner;

int main() {
  Motion m;
  assert(!m.reserve(0,"initial",Direction::extend));
  m.poll(1,true,false,false);
  assert(m.direction() == Direction::idle);
  m.poll(2,false,false,false);

  assert(m.reserve(10,"late",Direction::extend));
  m.release("late");
  assert(!m.advance(20,"late",0));
  assert(m.reserve(25,"hold",Direction::extend));
  assert(!m.reserve(25,"other",Direction::retract));
  assert(!m.advance(30,"other",0));
  assert(m.advance(30,"hold",0));
  assert(m.direction() == Direction::extend);
  assert(!m.advance(35,"hold",0));
  assert(m.advance(370,"hold",1));
  assert(!m.advance(380,"hold",2)); // Deadline is measured from the preceding grant.
  assert(m.direction() == Direction::idle);

  m.poll(450,true,false,false);
  assert(m.owner() == Owner::handset);
  m.stop();
  m.poll(510,true,false,false);
  assert(m.direction() == Direction::idle);
  m.poll(520,false,false,false);
  assert(m.reserve(525,"x",Direction::retract));
  assert(m.advance(526,"x",0));
  m.poll(530,true,false,false);
  assert(m.direction() == Direction::idle);
  assert(!m.advance(540,"x",1));
  m.poll(581,true,false,false);
  assert(m.owner() == Owner::handset && m.direction() == Direction::extend);
  m.release("x");
  assert(m.owner() == Owner::handset);
  m.poll(590,true,true,false);
  m.poll(650,true,false,false);
  assert(m.direction() == Direction::idle);
  m.poll(651,false,false,false);
  m.poll(652,true,false,true);
  assert(m.fault_latched() && !m.acknowledge());
  m.poll(700,true,false,false);
  assert(!m.acknowledge());
  m.poll(701,false,false,false);
  assert(m.acknowledge());
  assert(m.direction() == Direction::idle);
  m.poll(702,false,false,false);
  m.poll(703,false,true,false);
  m.poll(12703,false,true,false);
  assert(m.direction() == Direction::idle);
  m.poll(12760,false,true,false);
  assert(m.direction() == Direction::idle);

  Motion wrap;
  wrap.poll(UINT32_MAX-100,false,false,false);
  assert(wrap.reserve(UINT32_MAX-90,"wrap",Direction::extend));
  assert(wrap.advance(UINT32_MAX-20,"wrap",0));
  assert(wrap.advance(200,"wrap",1));
  wrap.poll(329,false,false,false);
  assert(wrap.direction() == Direction::idle);

  // Release during the neutral interval must discard the queued direction.
  Motion reversal;
  reversal.poll(0,false,false,false);
  reversal.poll(1,true,false,false);
  reversal.poll(3,false,true,false);
  reversal.poll(4,false,false,false);
  reversal.poll(90,false,false,false);
  assert(reversal.direction() == Direction::idle);
}
