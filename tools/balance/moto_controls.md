# Steering a vehicle with a thumb: hold the ground, or a stick (26 Dec)

A modelled right thumb (tools/qa/moto_controls.js), 390 by 844, 6 rides each. A model of a hand, not a hand.

| | Off the way (tiles) | Thumb hides the way ahead | Beyond an easy reach |
|---|---|---|---|
| Motorcycle, hold the ground | 0.11 | 77% of the time | always |
| Motorcycle, stick | 0.21 | never | never |
| Truck, hold the ground | 0.31 | 67% | always |
| Truck, stick | 0.22 | never | never |

- Zoom failed because a second finger was ignored, not because of holding the ground. It works with either now.
- Rev while riding, getting off to mend, and leaving the bike as bait: the automatic riders win about as often as without (tools/qa/moto_check.js: rev, fix, decoy). They are choices, not an edge.
- A phone sends no click for a finger that comes down while another is on the glass: buttons beside a stick must act when the finger lifts.
