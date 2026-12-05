"""Executable design model for one remote gesture and its local overrides."""
import itertools
import unittest
from dataclasses import dataclass

LEASE_MS = 350


@dataclass
class Gesture:
    # Times are device-local. A grant is issued to the UI before it can reply.
    phase: str = "reserved"
    grant_issued: int = 0
    generation: int = 1
    sequence: int = 0
    deadline: int = LEASE_MS

    def close(self):
        self.phase = "closed"

    def receive(self, event, now, generation=1, sequence=0):
        if now >= self.deadline:
            self.close()
        if event == "stop" or event == "takeover" or event == "fault":
            self.close()
        if generation != self.generation or self.phase == "closed":
            return
        if event == "release":
            self.close()
            return
        if event == "start" and self.phase == "reserved":
            self.phase = "running"
        elif event == "renew" and self.phase == "running" and sequence == self.sequence:
            self.deadline = self.grant_issued + LEASE_MS
        else:
            return
        self.sequence += 1
        self.grant_issued = now


class MotionProtocolModelTests(unittest.TestCase):
    def test_terminal_events_win_in_all_orders(self):
        for terminal in ("release", "stop", "takeover", "fault"):
            for order in itertools.permutations(("start", "renew", terminal, "start")):
                session = Gesture()
                closed = False
                for now, event in enumerate(order, 1):
                    session.receive(event, now, sequence=session.sequence)
                    closed |= event == terminal
                    if closed:
                        self.assertEqual(session.phase, "closed", order)

    def test_expiry_before_renewal_including_exact_boundary(self):
        for arrival in (349, 350, 351):
            session = Gesture()
            session.receive("start", 10)
            session.receive("renew", arrival, sequence=1)
            self.assertEqual(session.phase == "running", arrival < LEASE_MS)

    def test_late_packet_does_not_buy_a_full_new_lease(self):
        session = Gesture()
        session.receive("start", 5)
        session.receive("renew", 340, sequence=1)
        self.assertEqual(session.deadline, 355)
        # Response for the next grant has not been sent by the UI.
        session.receive("renew", 345, sequence=1)
        self.assertEqual(session.deadline, 355)
        session.receive("tick", 355)
        self.assertEqual(session.phase, "closed")

    def test_old_release_and_renew_cannot_affect_next_operation(self):
        session = Gesture(generation=2)
        session.receive("start", 10, generation=2)
        session.receive("release", 20, generation=1)
        session.receive("renew", 25, generation=1, sequence=1)
        self.assertEqual((session.phase, session.deadline), ("running", LEASE_MS))
        session.receive("stop", 30, generation=1)
        self.assertEqual(session.phase, "closed")

    def test_absolute_bound_from_actual_finger_release(self):
        # The last outstanding response can be delayed after release. Its grant
        # was issued before that finger-up and fixes the latest drive deadline.
        for grant_issued in (1, 50, 200):
            for finger_up in range(grant_issued, 350):
                for arrival in (finger_up, 349, 350, 400):
                    if arrival < finger_up:
                        continue
                    session = Gesture()
                    session.receive("start", grant_issued)
                    session.receive("renew", arrival, sequence=1)
                    session.receive("tick", finger_up + LEASE_MS)
                    self.assertEqual(session.phase, "closed")

    def test_reference_counterexamples(self):
        # A release handled only for active sessions misses a pending start.
        naive_running = False
        for event in ("release", "start"):
            naive_running = event == "start"
        self.assertTrue(naive_running)
        # With a receive-time lease, a response sent before finger-up (10 ms)
        # and delivered at 340 ms keeps drive authorized until 690 ms.
        self.assertGreater(340 + LEASE_MS, 10 + LEASE_MS)


if __name__ == "__main__":
    unittest.main()
