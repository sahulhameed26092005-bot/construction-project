// Activity names from Appendix A and B of the project brief. (M) = milestone, (R) = repeats per location.
export const RAW: Record<string, [string, string][]> = {
 "A1": [
  [
   "Project Start and Pre-Construction",
   "Letter of award (M); Contract agreement signed (M); Kick-off meeting; Project team mobilised; Baseline schedule approved (M); Insurance and bank guarantees; Quality plan; Safety plan; Site handed over (M)"
  ]
 ],
 "A2": [
  [
   "Site Survey and Investigation",
   "Boundary and topographic survey; Soil investigation; Soil report received (M); Existing utility survey; Tree and structure survey; Benchmark and grid marking"
  ]
 ],
 "A3": [
  [
   "Statutory Approvals",
   "Land use / zoning; Building plan approval; RERA registration; Environmental clearance; Consent to Establish; Airport height clearance; Fire NOC (provisional); Tree cutting permission; Road cutting permission; Mining / earth permit; Building and other construction workers (BOCW) registration; Contract labour licence; Temporary power and water; Electrical inspectorate approval; Lift licence; Consent to Operate; Fire NOC (final); Completion certificate; Occupancy certificate"
  ]
 ],
 "A4": [
  [
   "Design and Drawings",
   "Concept design; Schematic design; Design basis report; Architectural drawings; Structural design and drawings; Electrical, plumbing, HVAC and fire drawings; Services coordination; Third-party design check; Good for Construction drawings issued (M); Shop drawings; Bar bending schedule; As-built drawings"
  ]
 ],
 "A5": [
  [
   "Procurement and Contracts",
   "BOQ and estimate; Contractor bids and award; Material approval; Purchase orders – cement, steel, concrete; Purchase orders – long-lead items; Factory inspection; Delivery at site"
  ]
 ],
 "A6": [
  [
   "Site Mobilisation",
   "Site clearing; Fencing / barricading; Access road; Site office, stores and labour camp; Temporary power and water; Batching plant; Tower crane / hoist; Site laboratory; Safety signs and first aid"
  ]
 ],
 "A7": [
  [
   "Testing, Commissioning and Handover",
   "System testing; Integrated testing; Snag list; Snag correction; Final cleaning; As-built drawings and O&M manuals; Client training; Final inspection; Practical completion (M); Handover to client (M); Final bill; Defect liability period ends (M)"
  ]
 ],
 "B1": [
  [
   "Foundation",
   "marking; excavation; anti-termite treatment; PCC; footing; column to plinth; plinth beam; backfilling; plinth completed (M)"
  ],
  [
   "Structure (R per floor)",
   "columns; beam and slab formwork; reinforcement; electrical conduits in slab; slab concrete; curing; de-shuttering; staircase"
  ],
  [
   "Walls and roof",
   "blockwork / brickwork; lintels and sills; parapet; water tank; roof waterproofing"
  ],
  [
   "Finishes",
   "internal plaster; external plaster; wiring; plumbing; bathroom waterproofing; flooring; wall tiles; doors and windows; false ceiling; kitchen; painting; sanitary and electrical fittings"
  ],
  [
   "External",
   "compound wall; gate; septic tank / sewer connection; rainwater harvesting; paving; garden"
  ]
 ],
 "B2": [
  [
   "Substructure",
   "shoring / diaphragm wall; dewatering; mass excavation; piling; pile tests; pile caps; PCC; raft waterproofing; raft reinforcement; raft concrete; basement retaining walls; basement slabs (R); backfilling"
  ],
  [
   "Superstructure (R per tower and floor)",
   "columns and shear walls; lift core; slab formwork; reinforcement; post-tensioning; conduits and sleeves; slab concrete; curing; de-shuttering and back-propping; structure topped out (M)"
  ],
  [
   "Masonry and plaster (R)",
   "blockwork; door frames; internal plaster; external plaster"
  ],
  [
   "Waterproofing (R)",
   "bathrooms; balconies; terrace; podium; ponding test"
  ],
  [
   "Finishes (R)",
   "flooring; wall tiles; false ceiling; doors; windows; railings; kitchen platform; putty; painting; lobby"
  ],
  [
   "Services (R)",
   "risers and shafts; electrical; plumbing and drainage; fire-fighting; fire alarm; ventilation; low-voltage systems"
  ],
  [
   "Main equipment",
   "lifts; transformer; HT / LT panels; DG sets; pumps; STP; WTP; tanks"
  ],
  [
   "Facade",
   "scaffold / gondola; cladding; glazing; external paint"
  ],
  [
   "External and amenities",
   "internal roads; storm drains; sewer; street lights; landscape; clubhouse; swimming pool; compound wall; gate"
  ],
  [
   "Handover (R per flat)",
   "flat inspection; snag correction; flat handover"
  ]
 ],
 "B3": [
  [
   "Facade",
   "mock-up; curtain wall brackets; unitised panels; ACP / stone; water test"
  ],
  [
   "HVAC",
   "chillers; cooling towers; AHUs; ducting (R); chilled water piping (R); balancing"
  ],
  [
   "Common areas",
   "atrium; escalators; lifts; toilets (R); signage; food court; parking marking; parking management system"
  ],
  [
   "Hotel only",
   "mock-up room; guest rooms (R); kitchen equipment; laundry; furniture and equipment"
  ],
  [
   "Building systems",
   "BMS; CCTV; access control; public address; tenant handover (R)"
  ]
 ],
 "B4": [
  [
   "Hospital",
   "operating theatres; medical gas pipeline; nurse call; clean room HVAC; radiation shielding for imaging rooms; CSSD; isolation rooms; mortuary; medical equipment; ETP / STP"
  ],
  [
   "School / college",
   "classrooms (R); laboratories; library; auditorium; sports ground; ramps and accessibility"
  ],
  [
   "Auditorium / public",
   "acoustic treatment; stage; seating; audio-visual"
  ],
  [
   "Religious building",
   "foundation and plinth; stone carving; stone erection; dome / tower; consecration date (M)"
  ]
 ],
 "B5": [
  [
   "Earthwork",
   "cutting and filling; ground improvement; compaction"
  ],
  [
   "Foundations",
   "excavation; footings / pedestals (R); anchor bolts; tie beams; machine foundations"
  ],
  [
   "Steel structure",
   "fabrication drawings; fabrication; blasting and painting; delivery; columns (R); rafters; bracing; purlins and girts; alignment and grouting; crane girder"
  ],
  [
   "Envelope",
   "roof sheets; insulation; skylights; wall cladding; gutters; louvres; rolling shutters; dock levellers"
  ],
  [
   "Floor",
   "sub-base; vapour barrier; reinforcement; floor concrete (R per bay); joint cutting; floor hardener / epoxy"
  ],
  [
   "Services",
   "power substation; cable trays; lighting; compressed air; process piping; fire hydrant and sprinkler; ventilation; EOT crane; ETP"
  ],
  [
   "Cold storage",
   "insulated panels; refrigeration; cold doors; temperature trial"
  ],
  [
   "Data centre",
   "raised floor; UPS and batteries; precision cooling; gas suppression; integrated system test"
  ],
  [
   "External",
   "roads; weighbridge; truck parking; storm drains; security cabin"
  ]
 ],
 "B6": [
  [
   "Preparation",
   "centre line survey; clearing and grubbing; tree cutting; utility shifting; land handed over (R); traffic diversion"
  ],
  [
   "Earthwork (R per chainage and side)",
   "roadway excavation; embankment; subgrade; field density test"
  ],
  [
   "Pavement (R)",
   "GSB; WMM / CTB; prime coat; DBM; tack coat; BC / SDBC; or DLC; PQC; joint cutting and sealing"
  ],
  [
   "Drainage and structures",
   "pipe culverts (R); box culverts (R); minor bridges; side drains; retaining / RE walls"
  ],
  [
   "Road furniture",
   "kerb and median; signs; road marking; crash barrier; studs; km stones; street lights; bus bays; toll plaza; shoulder and turfing"
  ],
  [
   "Completion",
   "roughness test; road safety audit; open to traffic (M)"
  ],
  [
   "Runway only",
   "runway lights; markings; runway strip grading; friction test"
  ]
 ],
 "B7": [
  [
   "Foundation (R per pier / abutment)",
   "pile boring; pile cage; pile concrete; pile integrity / load test; well sinking; open foundation; pile cap"
  ],
  [
   "Substructure (R)",
   "pier; pier cap; abutment; returns / wing walls; pedestals; bearings"
  ],
  [
   "Superstructure (R per span)",
   "casting yard; girder casting; prestressing and grouting; steel girder fabrication; launching; deck reinforcement; deck concrete; diaphragms; segment erection"
  ],
  [
   "Finishing",
   "expansion joints; crash barrier; railing; approach slab; approach embankment / RE wall; wearing coat; drainage spouts; lighting; load test; open to traffic (M)"
  ],
  [
   "Underpass only",
   "box casting; box pushing; dewatering pump house"
  ]
 ],
 "B8": [
  [
   "Viaduct (R)",
   "use B7 foundation, substructure and segment launching; parapet"
  ],
  [
   "Underground",
   "diaphragm wall; station excavation; base slab; concourse and platform slabs; TBM assembly; TBM drive (R); ring erection; cross passages; TBM breakthrough (M)"
  ],
  [
   "Station (R)",
   "structure; roof; platform; finishes; lifts and escalators; services; platform doors; signs"
  ],
  [
   "Track",
   "formation; blanketing; ballast; sleepers; rail laying; welding; ballastless track; turnouts"
  ],
  [
   "Systems",
   "traction power; overhead line / third rail; signalling; telecom; fare collection; trial run (M); safety authority approval (M); revenue service (M)"
  ]
 ],
 "B9": [
  [
   "Pipeline (R per chainage)",
   "trench excavation; bedding; pipe laying and jointing; valves and chambers; thrust blocks; pressure test; backfilling; road restoration; flushing and disinfection; house connections (R)"
  ],
  [
   "Sewer (R)",
   "manholes; pipe laying; leakage test; pumping station; rising main"
  ],
  [
   "Treatment plant structures (R)",
   "intake; inlet works; clarifier; filter house; aeration / SBR tank; clear water reservoir; chemical house; sludge handling; admin building; water tightness test"
  ],
  [
   "Overhead tank",
   "foundation; shaft / columns; ring beam; container; dome; pipework; water tightness test"
  ],
  [
   "Mechanical and electrical",
   "pumps; blowers; panels; SCADA; instruments; wet trial; process stabilisation; water quality results (M); trial operation"
  ]
 ],
 "B10": [
  [
   "River works",
   "coffer dam; diversion channel; river diverted (M)"
  ],
  [
   "Dam",
   "foundation excavation; rock treatment; curtain grouting; drainage holes; body concrete / RCC / embankment (R per block and lift); galleries; spillway; gates and hoists; instruments; reservoir filling (M)"
  ],
  [
   "Canal (R per reach)",
   "excavation; embankment; lining; cross drainage works; regulators; outlets; service road"
  ],
  [
   "Tunnel (R per chainage)",
   "portal; excavation; rock bolts; shotcrete; steel ribs; waterproof membrane; final lining; invert; grouting; ventilation; lighting; breakthrough (M)"
  ]
 ],
 "B11": [
  [
   "Jetty, berth, breakwater, harbour",
   "Bathymetric survey; dredging; reclamation; ground improvement; pile casting; marine piling (R); pile cut and muff; precast beams and planks (R); deck concrete (R); fenders; bollards; breakwater core (R); armour layer (R); navigation aids; crane rails; utilities; trial berthing (M)"
  ]
 ],
 "B12": [
  [
   "Yard and buildings",
   "grading; earth mat; equipment foundations (R); transformer foundation and fire wall; oil pit; control room; cable trenches; gravel; fencing; roads and drains"
  ],
  [
   "Transmission line (R per tower)",
   "check survey; tower foundation; stub setting; tower erection; stringing; earthing; line test"
  ],
  [
   "Solar / wind civil",
   "piling or mounting foundations (R); turbine foundation (R); crane pad; internal roads; drainage"
  ],
  [
   "Completion",
   "inspection approval; charging (M)"
  ]
 ],
 "B13": [
  [
   "Interior fit-out",
   "Site measurement; layout and material boards; mock-up; demolition; partitions (R); false ceiling frame (R); electrical and data first fix (R); HVAC (R); sprinkler changes (R); floor levelling; flooring (R); wall finish (R); joinery; doors and glass; ceiling closing (R); second fix (R); painting (R); furniture; carpet; blinds; signs; branding; deep cleaning"
  ]
 ],
 "B14": [
  [
   "Renovation, repair and retrofit",
   "Condition survey; non-destructive tests; repair design; propping; removal of damaged concrete; rust removal and coating; repair mortar; crack injection; column jacketing (R); FRP wrapping (R); steel strengthening; waterproofing; replacement of services; replastering; painting; strength check after repair"
  ]
 ],
 "B15": [
  [
   "Demolition",
   "Structure survey; hazardous material survey; demolition method statement; permission; utility disconnection (M); neighbouring building survey; protection screens; soft strip; demolition by floor (R); foundation removal; debris sorting; debris disposal; dust and noise monitoring; site levelled and cleared (M)"
  ]
 ],
 "B16": [
  [
   "Landscaping and external works",
   "Rough grading; retaining walls; storm drains; irrigation; electrical ducts; paving (R); kerbs; water features; soil filling; tree planting (R); shrubs and lawn (R); outdoor furniture; lighting; play area; maintenance period"
  ]
 ]
};
