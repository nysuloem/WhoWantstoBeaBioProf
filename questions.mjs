// Original biology trivia. Format: level|discipline|question|correct|wrong|wrong|wrong
const raw = `
0|Cell biology|Which protein is the main component of the contractile ring during animal cytokinesis?|Actin|Tubulin|Lamin|Elastin
0|Physiology|Which hormone is secreted by pancreatic alpha cells?|Glucagon|Insulin|Somatostatin|Gastrin
0|Botany|In C4 plants, what is the first stable four-carbon product of carbon fixation?|Oxaloacetate|Pyruvate|Ribulose bisphosphate|3-phosphoglycerate
0|Genetics|What kind of genetic element is the bacterial lac operator?|A regulatory DNA sequence|A transfer RNA gene|A transposase enzyme|A ribosomal subunit
0|Biochemistry|Which amino acid contains a thiol group?|Cysteine|Methionine|Serine|Threonine
0|Microbiology|What enzyme synthesizes DNA from an RNA template?|Reverse transcriptase|DNA ligase|RNA primase|Topoisomerase
0|Evolution|Which phenomenon describes a sharp reduction in population size that alters allele frequencies?|Population bottleneck|Assortative mating|Gene conversion|Adaptive radiation
0|Histology|Which connective tissue cell produces antibodies?|Plasma cell|Fibroblast|Mast cell|Adipocyte
0|Physiology|Which term describes the volume of blood ejected by one ventricle per heartbeat?|Stroke volume|Cardiac output|End-systolic volume|Venous return
0|Ecology|Which ecological term describes the maximum population size an environment can sustain?|Carrying capacity|Biotic potential|Trophic efficiency|Population density
0|Zoology|In which animal phylum are the unique stinging cells called cnidocytes found?|Cnidaria|Ctenophora|Porifera|Placozoa
0|Neurobiology|Which glial cell type produces myelin around axons in the central nervous system?|Oligodendrocyte|Schwann cell|Astrocyte|Microglial cell
1|Physiology|Which protein binds calcium to initiate contraction in vertebrate skeletal muscle?|Troponin C|Troponin I|Tropomyosin|Calmodulin
1|Botany|Which phytohormone is associated with stomatal closure during water stress?|Abscisic acid|Gibberellin|Cytokinin|Brassinosteroid
1|Genetics|Which enzyme extends the repetitive ends of eukaryotic chromosomes?|Telomerase|Helicase|DNA polymerase alpha|Primase
1|Cell biology|Which cellular complex degrades proteins tagged with polyubiquitin chains?|Proteasome|Spliceosome|Signal recognition particle|Centrosome
1|Ecology|Which rule predicts that animals in colder climates tend to have shorter appendages?|Allen's rule|Gause's principle|Rensch's rule|Hamilton's rule
1|Biochemistry|Which TCA cycle enzyme is embedded in the inner mitochondrial membrane?|Succinate dehydrogenase|Citrate synthase|Aconitase|Fumarase
1|Microbiology|Which genus of bacteria is famously used to transfer genes into plants?|Agrobacterium|Clostridium|Staphylococcus|Lactobacillus
1|Zoology|Which invertebrates possess a feeding structure called a radula in most classes?|Molluscs|Annelids|Arthropods|Echinoderms
1|Development|What structure establishes the dorsal midline in early chordate development?|Notochord|Neural crest|Blastocoel|Yolk sac
1|Research methods|Which blotting technique uses antibodies to identify a specific protein?|Western blot|Southern blot|Northern blot|Eastern blot
1|Genetics|Which stage of meiosis is characterized by crossing over between homologous chromosomes?|Prophase I|Metaphase I|Anaphase II|Telophase II
1|Ecology|What is the term for a species whose presence disproportionately affects community structure relative to its abundance?|Keystone species|Foundation species|Umbrella species|Indicator species
2|Physiology|Which kidney cells detect sodium chloride concentration in the distal tubule?|Macula densa cells|Podocytes|Mesangial cells|Principal cells
2|Cell biology|Which small GTPase regulates nuclear import and export?|Ran|Ras|RhoA|Rab5
2|Botany|What is the name of the protein complex that forms the primary photosynthetic oxygen-evolving catalyst?|Photosystem II|Photosystem I|Cytochrome b6f|ATP synthase
2|Evolution|Which term describes a trait that evolved for one function and is co-opted for another?|Exaptation|Pleiotropy|Heterosis|Epistasis
2|Genetics|Which histone variant is characteristically found at active centromeres in humans?|CENP-A|H2A.Z|H3.3|H2AX
2|Microbiology|Which nitrogenase metal cofactor is typical of the most common form of nitrogen-fixing enzyme?|Molybdenum-iron|Copper-zinc|Nickel-cobalt|Manganese-calcium
2|Ecology|Which ecologist introduced the concept of island biogeography with E. O. Wilson?|Robert MacArthur|G. Evelyn Hutchinson|Rachel Carson|Charles Elton
2|Biochemistry|What is the immediate product of ribonucleotide reductase's reaction on ADP?|dADP|dATP|AMP|ATP
2|Zoology|Which arachnid order includes harvestmen or daddy longlegs?|Opiliones|Araneae|Scorpiones|Solifugae
2|Development|Which embryonic tissue gives rise to the adrenal medulla?|Neural crest|Endoderm|Intermediate mesoderm|Surface ectoderm
2|Genetics|Which bacterial restriction enzyme recognizes the sequence GAATTC?|EcoRI|HindIII|BamHI|PstI
2|Biochemistry|Which amino acid residue in hemoglobin beta is replaced by valine in classical sickle-cell disease?|Glutamate|Glutamine|Aspartate|Lysine
2|Physiology|Which enzyme converts angiotensin I into angiotensin II?|Angiotensin-converting enzyme|Renin|Aldosterone synthase|Aromatase
2|Botany|Which plant hormone is synthesized from methionine via ACC?|Ethylene|Auxin|Abscisic acid|Gibberellin
2|Cell biology|Which motor protein transports cargo toward the minus ends of cytoplasmic microtubules?|Dynein|Kinesin-1|Myosin V|Myosin II
2|Genetics|Which enzyme in E. coli removes RNA primers during lagging-strand DNA synthesis?|DNA polymerase I|DNA polymerase III|DNA gyrase|DNA ligase
3|Cell biology|Which organelle membrane is enriched in the lipid cardiolipin?|Inner mitochondrial membrane|Nuclear envelope|Golgi membrane|Plasma membrane
3|Botany|Which enzyme initiates photorespiration by oxygenating ribulose-1,5-bisphosphate?|RuBisCO|PEP carboxylase|Nitrate reductase|Malate dehydrogenase
3|Evolution|What is the name of the hypothesis that species' evolutionary paths are constrained by their ancestral history?|Phylogenetic inertia|Red Queen hypothesis|Neutral theory|Competitive exclusion
3|Genetics|Which DNA repair pathway removes UV-induced pyrimidine dimers in humans?|Nucleotide excision repair|Base excision repair|Mismatch repair|Nonhomologous end joining
3|Microbiology|Which archaeal genus is widely known for producing bacteriorhodopsin?|Halobacterium|Methanobrevibacter|Sulfolobus|Pyrococcus
3|Biochemistry|Which coenzyme is derived from vitamin B1 and used by transketolase?|Thiamine pyrophosphate|Pyridoxal phosphate|Biotin|Tetrahydrofolate
3|Zoology|Which extant monotreme genus contains the platypus?|Ornithorhynchus|Tachyglossus|Zaglossus|Macropus
3|Research history|Which amino acid was incorporated in Nirenberg and Matthaei's classic poly-U experiment?|Phenylalanine|Proline|Lysine|Glycine
3|Zoology|Which phylum includes animals known as velvet worms?|Onychophora|Tardigrada|Nemertea|Priapulida
3|Cell biology|Which protein coat mediates retrograde vesicle transport from the Golgi toward the endoplasmic reticulum?|COPI|COPII|Clathrin|Caveolin
3|Microbiology|Which amino acid is incorporated into proteins in response to the UGA codon when the appropriate recoding machinery is present?|Selenocysteine|Pyrrolysine|Ornithine|Citrulline
3|Physiology|In mammalian brown adipose tissue, which protein uncouples oxidative phosphorylation to generate heat?|UCP1|ANT1|VDAC1|ATP5F1A
3|Genetics|Which protein forms the sliding clamp of the eukaryotic DNA replication machinery?|PCNA|RFC1|RPA1|MCM2
4|Physiology|Which mammalian protein mediates facilitated urea transport in red blood cells and carries the Kidd blood group antigens?|UT-B|AQP2|NKCC2|SGLT2
4|Ecology|Which diversity index is the exponential of Shannon entropy?|Hill number of order 1|Hill number of order 0|Simpson concentration|Species richness
4|Cell biology|Which protein is the catalytic core of Polycomb repressive complex 2 in mammals?|EZH2|BRCA1|SIRT1|DNMT1
4|Evolution|Which evolutionary biologist coined the term 'inclusive fitness' in the 1960s?|W. D. Hamilton|Sewall Wright|Ronald Fisher|Ernst Mayr
4|Microbiology|Which bacterial species gave its name to the type II CRISPR-associated nuclease commonly called SpCas9?|Streptococcus pyogenes|Staphylococcus aureus|Streptococcus pneumoniae|Salmonella enterica
4|Development|Which Drosophila maternal-effect gene encodes a transcription factor concentrated at the anterior pole of the early embryo?|bicoid|nanos|torso|oskar
4|Physiology|Which ion channel family is responsible for the funny current in cardiac pacemaker cells?|HCN|TRPV|ASIC|ClC
4|Botany|Which Arabidopsis protein is the mobile signal known as florigen?|FLOWERING LOCUS T|FLOWERING LOCUS C|CONSTANS|LEAFY
4|Ecology|Which ecologist demonstrated the keystone role of a predatory sea star by removing it from rocky intertidal plots?|Robert Paine|Joseph Connell|David Tilman|Eugene Odum
4|Cell biology|Which GTPase recruits COPII coat components at the endoplasmic reticulum?|Sar1|Arf1|Rab7|Ran
4|Zoology|Which invertebrate phylum includes the microscopic animals known as loriciferans?|Loricifera|Kinorhyncha|Gastrotricha|Rotifera
5|Physiology|Which ion channel mutation classically causes the human disorder familial hypokalemic periodic paralysis type 1?|CACNA1S|CFTR|KCNQ1|SCN5A
5|Botany|Which gymnosperm genus is native to the Namib Desert and typically produces only two persistent foliage leaves?|Welwitschia|Ephedra|Gnetum|Wollemia
5|Ecology|Who originally described the paradox of the plankton in 1961?|G. Evelyn Hutchinson|Robert MacArthur|E. O. Wilson|Robert Paine
5|Research history|Telomerase activity was first identified in extracts of which ciliate?|Tetrahymena thermophila|Paramecium tetraurelia|Stentor coeruleus|Euplotes crassus
5|Botany|Which enzyme reduces nitrite to ammonium in plant chloroplasts?|Ferredoxin-dependent nitrite reductase|Nitrate reductase|Glutamine synthetase|Glutamate synthase
5|Development|Which secreted BMP antagonist was identified through its ability to induce dorsal structures in Xenopus embryos?|Noggin|Nodal|Hedgehog|Wnt
5|Cell biology|Which budding yeast enzyme catalyzes methylation of histone H3 at lysine 79?|Dot1|Set1|Set2|Rtt109
5|Zoology|Which order of mammals includes pangolins?|Pholidota|Xenarthra|Tubulidentata|Afrosoricida
5|Biochemistry|Which enzyme converts methylmalonyl-CoA to succinyl-CoA using adenosylcobalamin?|Methylmalonyl-CoA mutase|Propionyl-CoA carboxylase|Malate synthase|Succinyl-CoA synthetase
6|Physiology|Which oxygen-binding protein contains a non-heme diiron center and occurs in several marine invertebrate groups?|Hemerythrin|Hemocyanin|Chlorocruorin|Myoglobin
6|Cell biology|Which enzyme's RNA component catalyzes removal of the 5-prime leader sequence from precursor tRNA?|RNase P|RNase H|RNase III|RNase T
6|Botany|Which Arabidopsis gene encodes a floral repressor that is epigenetically silenced during vernalization?|FLOWERING LOCUS C|CONSTANS|LEAFY|APETALA1
6|Evolution|Which biologist introduced the shifting balance theory of evolution?|Sewall Wright|Ronald Fisher|J. B. S. Haldane|Motoo Kimura
6|Ecology|Which scientist proposed the intermediate disturbance hypothesis in a 1978 paper on tropical rainforests and coral reefs?|Joseph Connell|Robert MacArthur|Robert Paine|David Tilman
6|Biochemistry|Which cofactor forms a covalent lipoyl group on the E2 subunit of the pyruvate dehydrogenase complex?|Lipoic acid|Thiamine pyrophosphate|Flavin adenine dinucleotide|Pyridoxal phosphate
6|Microbiology|Which genus of bacteria oxidizes nitrite to nitrate and includes species capable of complete ammonia oxidation?|Nitrospira|Nitrosomonas|Nitrosococcus|Nitrobacter
6|Zoology|Which phylum contains microscopic marine animals with a retractable head called a scalid-bearing introvert and eleven trunk segments?|Kinorhyncha|Priapulida|Loricifera|Nemertea
6|Development|Which maternal-effect gene in Drosophila encodes an RNA-binding protein that represses translation of maternal hunchback mRNA in the posterior?|nanos|bicoid|caudal|torso
`.trim();
function parse(raw){return raw.split('\n').map(line=>{const [level,category,question,correct,...wrong]=line.split('|');return {level:Number(level),category,question,correct,wrong,fact:question}})}
const previousBank=parse(raw);
const textbookRaw=`
0|Cell biology|Which organelle is the main site of ATP production during aerobic cellular respiration?|Mitochondrion|Golgi apparatus|Lysosome|Nucleus
0|Ecology|What term describes all the populations of different species living in the same area?|Community|Population|Biome|Species
0|Evolution|Which process increases the frequency of inherited traits that improve reproductive success?|Natural selection|Gene flow|Genetic drift|Mutation
0|Genetics|What is the term for the physical location of a gene on a chromosome?|Locus|Allele|Genotype|Phenotype
0|Physiology|What is the term for maintaining a relatively stable internal environment?|Homeostasis|Metamorphosis|Acclimatization|Sensation
0|Botany|Which vascular tissue transports water and dissolved minerals from plant roots?|Xylem|Phloem|Epidermis|Cortex
0|Biochemistry|Which class of biological molecules includes enzymes such as amylase?|Proteins|Lipids|Carbohydrates|Nucleic acids
0|Microbiology|Which structure is absent from bacteria but present in typical animal cells?|Membrane-bound nucleus|Ribosomes|Plasma membrane|DNA
0|Cell biology|What process moves water across a selectively permeable membrane down its water potential gradient?|Osmosis|Exocytosis|Active transport|Endocytosis
0|Zoology|What type of symmetry allows an animal to be divided into mirror-image left and right halves?|Bilateral symmetry|Radial symmetry|Spherical symmetry|Biradial symmetry
0|Genetics|Which cellular process produces haploid cells from a diploid precursor in animals?|Meiosis|Mitosis|Binary fission|Budding
0|Ecology|Which organisms convert inorganic carbon into organic molecules using light or chemical energy?|Autotrophs|Herbivores|Detritivores|Parasites
0|Evolution|What term describes differences in the DNA sequence among individuals in a population?|Genetic variation|Genetic linkage|Gene expression|Gene duplication
0|Physiology|In mammals, which type of blood vessel carries blood away from the heart?|Artery|Vein|Capillary|Venule
0|Biochemistry|Which carbohydrate is the major storage polysaccharide in animals?|Glycogen|Cellulose|Starch|Chitin
0|Cell biology|Which cell structure is responsible for translating messenger RNA into protein?|Ribosome|Centrosome|Lysosome|Nucleolus
0|Botany|Through which structures do leaves typically exchange gases with the atmosphere?|Stomata|Root hairs|Petals|Lenticels
0|Microbiology|What name is given to a virus that infects bacteria?|Bacteriophage|Retrovirus|Prion|Viroid
0|Physiology|Which molecule primarily carries oxygen in human red blood cells?|Hemoglobin|Albumin|Myosin|Fibrinogen
0|Ecology|Which term describes an interaction in which both species benefit?|Mutualism|Commensalism|Parasitism|Competition
1|Physiology|Which type of feedback counteracts a deviation from a physiological set point?|Negative feedback|Positive feedback|Feedforward control|Open-loop control
1|Cell biology|Which type of membrane transport moves a solute down its gradient through a protein without an external energy source?|Facilitated diffusion|Primary active transport|Secondary active transport|Endocytosis
1|Evolution|What is the term for changes in allele frequencies caused by random sampling?|Genetic drift|Natural selection|Gene flow|Assortative mating
1|Genetics|Which pattern of inheritance occurs when the heterozygote has an intermediate phenotype?|Incomplete dominance|Codominance|Complete dominance|X-linked inheritance
1|Ecology|What term describes the role of a species in its environment, including its use of resources?|Ecological niche|Habitat|Home range|Geographic range
1|Botany|Which plant tissue distributes sugars from source to sink tissues?|Phloem|Xylem|Epidermis|Endodermis
1|Biochemistry|What term describes the minimum energy required to initiate a chemical reaction?|Activation energy|Free energy change|Binding energy|Enthalpy change
1|Research methods|In an experiment, what is the variable deliberately changed by the researcher called?|Independent variable|Dependent variable|Confounding variable|Response variable
1|Microbiology|Which process allows bacteria to take up free DNA from their surroundings?|Transformation|Transduction|Conjugation|Translation
1|Zoology|Which type of circulatory system keeps the circulating fluid within vessels?|Closed circulatory system|Open circulatory system|Gastrovascular system|Water vascular system
1|Development|Which process forms the primary embryonic germ layers?|Gastrulation|Cleavage|Fertilization|Neurulation
1|Cell biology|Which process enables cells to break down and recycle their own damaged organelles?|Autophagy|Apoptosis|Exocytosis|Phagocytosis
1|Genetics|What type of mutation changes a codon to one encoding a different amino acid?|Missense mutation|Silent mutation|Nonsense mutation|Frameshift mutation
1|Ecology|What is the term for gradual changes in community composition following a disturbance?|Ecological succession|Biomagnification|Competitive exclusion|Niche partitioning
1|Biochemistry|Which bond joins two amino acids in a protein chain?|Peptide bond|Glycosidic bond|Phosphodiester bond|Ester bond
1|Physiology|Which term refers to the volume of blood pumped by one ventricle per minute?|Cardiac output|Stroke volume|Tidal volume|Vital capacity
1|Evolution|What term describes structures inherited from a common ancestor despite different functions?|Homologous structures|Analogous structures|Convergent traits|Acquired traits
1|Research methods|Which laboratory method amplifies a selected DNA sequence through repeated heating and cooling?|Polymerase chain reaction|Gel electrophoresis|DNA sequencing|Chromatography
1|Botany|What is the loss of water vapor from a plant called?|Transpiration|Respiration|Guttation|Translocation
1|Microbiology|Which term describes an organism that grows with or without oxygen?|Facultative anaerobe|Obligate aerobe|Obligate anaerobe|Microaerophile
2|Biochemistry|Which type of reversible enzyme inhibition can be overcome by increasing substrate concentration?|Competitive inhibition|Uncompetitive inhibition|Pure noncompetitive inhibition|Mixed inhibition
2|Evolution|Which process produces similar adaptations in independently evolving lineages?|Convergent evolution|Divergent evolution|Genetic drift|Gene flow
2|Ecology|Which term describes increasing pollutant concentrations at successively higher trophic levels?|Biomagnification|Bioaccumulation|Eutrophication|Biodegradation
2|Genetics|Which phenomenon occurs when a single gene influences multiple distinct traits?|Pleiotropy|Polygenic inheritance|Epistasis|Codominance
2|Cell biology|Which cellular process uses a proton gradient to drive ATP synthesis?|Chemiosmosis|Glycolysis|Fermentation|Substrate-level phosphorylation
2|Physiology|What term describes the difference in electrical potential across a resting cell membrane?|Resting membrane potential|Threshold potential|Action potential|Reversal potential
2|Botany|Which photosynthetic process competes with carbon fixation when Rubisco binds oxygen?|Photorespiration|Photophosphorylation|Fermentation|Calvin cycle
2|Microbiology|Which mechanism transfers bacterial DNA via a virus?|Transduction|Transformation|Conjugation|Transposition
2|Development|Which term describes a cell that can form any body cell type but not a complete organism with extraembryonic tissues?|Pluripotent|Totipotent|Multipotent|Unipotent
2|Research methods|What experimental design principle reduces systematic differences between treatment groups by assigning subjects by chance?|Randomization|Replication|Blinding|Standardization
2|Ecology|Which population growth model predicts a plateau as population size approaches carrying capacity?|Logistic growth|Exponential growth|Linear growth|Geometric growth
2|Evolution|What form of selection favors individuals at both extremes of a trait distribution?|Disruptive selection|Directional selection|Stabilizing selection|Purifying selection
2|Biochemistry|What concept describes an enzyme's activity changing when a molecule binds away from its active site?|Allosteric regulation|Competitive inhibition|Substrate depletion|Covalent catalysis
2|Genetics|Which term describes one gene modifying or masking the phenotypic expression of another gene?|Epistasis|Pleiotropy|Codominance|Genetic linkage
2|Physiology|What is the term for increased ventilation relative to metabolic carbon dioxide production?|Hyperventilation|Hypoventilation|Apnea|Hypoxemia
2|Cell biology|Which programmed process removes cells through regulated self-destruction, typically without releasing their contents?|Apoptosis|Necrosis|Autophagy|Mitosis
2|Ecology|What is the term for indirect effects of changes in predator abundance on organisms at lower trophic levels?|Trophic cascade|Ecological succession|Resource partitioning|Competitive release
2|Botany|Which physical quantity determines the direction of water movement between plant cells?|Water potential|Solute concentration alone|Electrical potential|Temperature gradient
2|Microbiology|Which process converts atmospheric nitrogen gas into ammonia?|Nitrogen fixation|Nitrification|Denitrification|Ammonification
2|Research methods|Which statistical error occurs when a true null hypothesis is incorrectly rejected?|Type I error|Type II error|Sampling bias|Confounding
`.trim();
export const QUESTION_PROFILE='textbook-first-v3';
export const isCurrentGeneratedQuestion=q=>q.level>=3||q.difficultyProfile===QUESTION_PROFILE;
export const retiredSeedBank=previousBank.filter(q=>q.level<3);
export const bank=[...parse(textbookRaw),...previousBank.filter(q=>q.level>=3)];
export const difficultyGuide=[
 'Undergrad: easy, widely taught first-year university textbook biology. Familiar structures, functions, definitions and central principles. A biology student should recognize the answer without needing a specialized course.',
 'Undergrad Thesis Student: easy-to-moderate general undergraduate textbook concepts, simple research methods and familiar biological processes. Slightly harder than Undergrad, but no niche terminology or specialist facts.',
 'Master’s Student: moderate general textbook knowledge of foundational biological mechanisms and principles. Reward broad biology literacy and distinguish closely related concepts, not familiarity with a particular research field. Still accessible to a well-rounded undergraduate biology major.',
 'PhD Student: make the first substantial difficulty jump here. Begin genuinely specialist trivia: specific organisms, mechanisms, molecular components, discoveries and established facts that normally require advanced coursework or research exposure.',
 'PhD Candidate: harder specialist facts, less commonly taught mechanisms and specific taxa or findings.',
 'Post-Doctoral Fellow: advanced and uncommon research knowledge across subdisciplines; plausible specialist distractors.',
 'Biology Professor: exceptionally challenging, uncommon but well-established biological facts, even for a biologist working outside that specialty.'
];
export function questionPrompt(existing){
 return [
 'Generate 21 original four-option biology trivia questions, exactly 3 per level 0 through 6. This is a fast-paced university television-style trivia game.',
 ...difficultyGuide.map((rule,i)=>i+' '+rule),
 'The first three levels must be broad-access general biology, using familiar principles found in standard introductory and core undergraduate biology textbooks. Do not ask for obscure species, specific researcher names, named specialist proteins, exact molecular residues, uncommon gene names, rare enzyme cofactors, or fine-grained details from niche subdisciplines at levels 0, 1 or 2. Save these for levels 3 and above.',
 'Difficulty is determined by the rarity and specificity of the knowledge needed, not by multi-step reasoning, long stems, technical jargon, calculations or trick wording. Increase difficulty gently from levels 0 to 2, then sharply at level 3 and progressively through 6. Cover physiology, cell biology, ecology, evolution, genetics, zoology, microbiology, botany, biochemistry, development and research methods across the batch.',
 'Use concise standalone questions and four credible, similar-length, same-category choices with exactly one unambiguous correct answer. Avoid clues in stems, tautologies, disputed facts, and paraphrases or reversed versions of previously used questions. Return the requested JSON with level, category, question, correct, three wrong answers, and a short canonical tested fact.',
 'Existing facts / questions: '+JSON.stringify(existing.map(q=>[q.fact,q.question,q.correct]))
 ].join('\n');
}
