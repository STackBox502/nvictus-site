// Visual observations from the local publisher gallery. No measurement inputs.
const visualNotes={
 "100381GHR": "Pair of forward gables over the outer window bays. Keep the entries recessed together beneath the long main roof.",
 "100322GHR": "Flat-topped street parapet with two recessed upper bays. The rear elevation reveals a pitched roof behind it.",
 "100303GHR": "Two front gables above separate outer porches, a lower central window pair and a transverse main roof. Check the two porch projections separately.",
 "100354GHR": "Stepped rectangular street facade and recessed lower entry. Roof behind the parapet is unconfirmed.",
 "100365GHR": "Two-storey composition with an offset front gable, flat window bay and sheltered entry. Preserve the upper balcony.",
 "100329GHR": "Long front-to-back gable and a shallow central entry canopy. Check the upper open areas before filling any floor.",
 "38006LB": "Paired main gables, two small entry canopies and two open rear patios. Check the mirrored stairs.",
 "100307GHR": "Two tall front gables with lower adjoining roof wings. Use the rear elevation for the reduced rear mass.",
 "100318GHR": "Very narrow gable with deep overhang, expressed rafters and upper porch. Keep the street entrance below.",
 "100317GHR": "Tall asymmetric front opening under a single gable. Preserve the stacked porch, balcony and external side stair.",
 "100320GHR": "Two overlapping front gables with staggered heights. Keep both entry doors and rear deck line.",
 "85338MS": "Narrow two-storey front gable with a separate lower porch canopy and small entry gable.",
 "420163WNT": "Long transverse main roof with paired doors along the porch. Preserve the side roof extensions.",
 "100310GHR": "Hipped main mass with a projecting central front gable and covered outer entrances.",
 "67838MG": "Long duplex with end gables and opposed entries. Turn the landscape sheet counterclockwise to align the stair side with the left of the saved trace.",
 "100324GHR": "Overlapping entry gables in front of a transverse roof. Check the paired outer entry doors, not a garage opening.",
 "680677VR": "Offset porch gable in front of the main gable. Screen the two documented porch edges and keep pitch unverified.",
 "420007WNT": "Long ridge parallel to the street and full-width sheltered porch. Check the rear projection and the left and right elevations.",
 "267104SPK": "Simple front gable with a smaller peaked entrance hood. Check the blank side wall against the side photo.",
 "46434LA": "Steep transverse main roof and projecting open porch gable. Check the loft and rear projection against the aerial view.",
 "430823SNG": "Right cross-gable over the two-level bay. Lower shed canopy over the left porch. Keep the rear deck open and the optional awning separate.",
 "677000NWL": "Full front gable above a recessed covered porch. Preserve the offset posts and the opposite blank side.",
 "865001SHW": "Low hipped metal roof with a smaller entry hip. Preserve the facade recess and rear patio.",
 "405072FDC": "Long metal roof with a centered timber porch gable. The rear porch is a separate projection.",
 "420116WNT": "One narrow front gable spanning the full porch with centered steps. Long side elevations run back from the street.",
 "421038HFC": "Split sloping roof silhouettes meet at a raised vertical step. Keep the sheltered entrance on the right.",
 "25039DH": "Transverse main roof and centered porch gable with open sides. Check front and rear outdoor spaces separately.",
 "421024HFC": "Large forward gable to the left, recessed porch to the right and a transverse roof behind.",
 "12727MA": "Layered gable ends with exposed brackets over the porch. The basement stair image is a variant, not an upper floor.",
 "380025ASH": "Asymmetric hip with a prominent right front gable. Keep the left porch recess and right-hand projection.",
 "421010HFC": "Opposing shed slopes at different ridge heights, taller on the left. Compare both side silhouettes and the rear step.",
 "85384MS": "Narrow two-level home with rising shed roof, lower entry canopy and rear garage. Check vehicle access separately.",
 "85375MS": "Three-level paired homes with garage doors below a projecting middle floor. Preserve the central raised roof plane.",
 "85379MS": "Narrow three-level facade with an angled shed top and vertical screen over the garage. Check rear suite access.",
 "52535WM": "Wide single level with hip roof and two small gabled entrance projections. Use overhead view to locate valleys.",
 "680684VR": "Long side gable with separate mirrored doors under one continuous eave. Preserve spacing between entries.",
 "420145WNT": "Transverse metal roof with a lower paired entry canopy and separate rear porches. Check the side shed extensions.",
 "52401WM": "Cottage Duplex. Hip roof with a smaller forward entry gable. Use the original interactive study as an additional reference and check the two offices.",
 "52375WM": "Pair of compact front gables and entry hoods. Use the aerial reference to check the main ridge and returns."
};
function renderInstructions(v,cfg,data){
 const id=v.layout?.id||v.project?.plan;
 return [id?'Plan '+id:'Custom design',cfg.style+' finish',data.floors.length+' floors',cfg.view+' view',
 v.lot?'Lot '+v.lot.w+' × '+v.lot.d+' ft. Front, left, right, rear setbacks in feet '+[v.lot.front,v.lot.left,v.lot.right,v.lot.rear].join(', ')+'.':'',
 visualNotes[id]?'Original design cues. '+visualNotes[id]+' Preserve any intentional design edits visible in this view.':cfg.roof+' roof'].filter(Boolean).join(' · ')
}

// Explicit source pages checked separately. Never infer a PDF from the designer suffix.
const designerExamples=[
 [["100303GHR","100381GHR","100354GHR","100365GHR","100322GHR","100329GHR","100307GHR","100318GHR","100320GHR","100317GHR","100324GHR","100310GHR"],9,"https://assets.architecturaldesigns.com/designer_included/1135/GHR_Sample_Plan_Set.pdf"],
 [["85338MS","85375MS","85384MS","85379MS"],6,"https://assets.architecturaldesigns.com/designer_included/151/MS_-_Sample_Plan.pdf"],
 [["420163WNT","420007WNT","420116WNT","420145WNT"],7,"https://assets.architecturaldesigns.com/designer_included/713/WNT_Sample_Plan.pdf"],
 [["680677VR"],7,"https://assets.architecturaldesigns.com/designer_included/106/VR_-_Sample_Plan.pdf"],
 [["677000NWL"],8,"https://assets.architecturaldesigns.com/designer_included/908/NWL-SamplePlan.pdf"],
 [["46434LA"],16,"https://assets.architecturaldesigns.com/designer_included/109/LA_Sample_Secured.pdf"],
 [["267104SPK"],5,"https://assets.architecturaldesigns.com/designer_included/927/SPK_-_Sample_Plan.pdf"],
 [["12727MA"],11,"https://assets.architecturaldesigns.com/designer_included/22/MA_Sample_Plan.pdf"],
 [["421038HFC","421024HFC","421010HFC"],7,"https://assets.architecturaldesigns.com/designer_included/1434/HFC_Sample_Plan.pdf"],
 [["52535WM","52375WM","52401WM"],15,"https://assets.architecturaldesigns.com/designer_included/12/WM_Sample_Plan_Set_WaterMark.pdf"]
];
function publisherLinks(root,id){
 root.replaceChildren();
 const h=catalog.find(h=>h.id===id);
 if(!h)return;
 const pdf=designerExamples.find(([ids])=>ids.includes(id));
 function link(label,url){
  const a=studioEl('a','',label);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';root.append(a)
 }
 link('Publisher page · '+id,h.u);
 if(pdf)link('Designer sample ↗ · '+pdf[1]+' pages',pdf[2]);
 root.append(studioEl('div','minor',pdf?'This sample illustrates the designer’s sheet format. Verify the plan number and revision before pricing.':'No sample verified for this plan. Check the publisher page for current drawings.'))
}
