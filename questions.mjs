// Original biology trivia. Format: level|discipline|question|correct|wrong|wrong|wrong
const raw = `
0|Cell biology|Which organelle contains most of a human cell's DNA?|Nucleus|Golgi apparatus|Ribosome|Lysosome
0|Botany|Which green pigment helps plants capture light energy?|Chlorophyll|Melanin|Hemoglobin|Keratin
0|Zoology|What is the largest living species of animal?|Blue whale|African elephant|Whale shark|Giant squid
0|Physiology|Which organ pumps blood around the human body?|Heart|Liver|Lung|Kidney
0|Genetics|What does the D in DNA stand for?|Deoxyribonucleic|Dihydrogen|Dipeptide|Dicarboxylic
0|Ecology|An animal that eats only plants is called what?|Herbivore|Carnivore|Omnivore|Detritivore
0|Evolution|Which scientist is most associated with natural selection alongside Alfred Russel Wallace?|Charles Darwin|Gregor Mendel|Louis Pasteur|Robert Hooke
0|Microbiology|What group of organisms includes yeast and mushrooms?|Fungi|Bacteria|Animals|Algae
0|Anatomy|Which of these is a bone in the human thigh?|Femur|Radius|Tibia|Scapula
0|Botany|Which plant structure typically absorbs water from the soil?|Roots|Petals|Fruits|Stomata
1|Physiology|Which neurotransmitter is released at vertebrate skeletal neuromuscular junctions?|Acetylcholine|Dopamine|Serotonin|Glutamate
1|Cell biology|What is the main structural protein of microtubules?|Tubulin|Actin|Collagen|Myosin
1|Ecology|Which term describes a species' functional role in its environment?|Niche|Biome|Habitat|Range
1|Evolution|What is the name for structures with shared ancestry, such as a whale flipper and human arm?|Homologous|Analogous|Vestigial|Convergent
1|Genetics|Which RNA carries amino acids to the ribosome?|Transfer RNA|Messenger RNA|Ribosomal RNA|Small nuclear RNA
1|Botany|Which tissue conducts sugars through vascular plants?|Phloem|Xylem|Epidermis|Cork
1|Biochemistry|Which vitamin can be synthesized in human skin after exposure to UVB?|Vitamin D|Vitamin C|Vitamin B12|Vitamin K
1|Microbiology|Which bacterial structure is primarily responsible for motility in many species?|Flagellum|Capsule|Plasmid|Ribosome
1|Zoology|What phylum includes sea stars and sea cucumbers?|Echinodermata|Cnidaria|Mollusca|Annelida
1|Anatomy|Which chamber of the human heart has the thickest muscular wall?|Left ventricle|Right ventricle|Left atrium|Right atrium
2|Cell biology|Which protein is the main component of the contractile ring during animal cytokinesis?|Actin|Tubulin|Lamin|Elastin
2|Physiology|Which hormone is secreted by pancreatic alpha cells?|Glucagon|Insulin|Somatostatin|Gastrin
2|Botany|In C4 plants, what is the first stable four-carbon product of carbon fixation?|Oxaloacetate|Pyruvate|Ribulose bisphosphate|3-phosphoglycerate
2|Ecology|What term describes the replacement of species following a disturbance?|Succession|Eutrophication|Biomagnification|Facilitation
2|Genetics|What kind of genetic element is the bacterial lac operator?|A regulatory DNA sequence|A transfer RNA gene|A transposase enzyme|A ribosomal subunit
2|Biochemistry|Which amino acid contains a thiol group?|Cysteine|Methionine|Serine|Threonine
2|Zoology|Which vertebrate group has the characteristic lateral line sensory system?|Fishes|Birds|Mammals|Reptiles
2|Microbiology|What enzyme synthesizes DNA from an RNA template?|Reverse transcriptase|DNA ligase|RNA primase|Topoisomerase
2|Evolution|Which phenomenon describes a sharp reduction in population size that alters allele frequencies?|Population bottleneck|Assortative mating|Gene conversion|Adaptive radiation
2|Histology|Which connective tissue cell produces antibodies?|Plasma cell|Fibroblast|Mast cell|Adipocyte
3|Physiology|Which protein binds calcium to initiate contraction in vertebrate skeletal muscle?|Troponin C|Troponin I|Tropomyosin|Calmodulin
3|Botany|Which phytohormone is associated with stomatal closure during water stress?|Abscisic acid|Gibberellin|Cytokinin|Brassinosteroid
3|Genetics|Which enzyme extends the repetitive ends of eukaryotic chromosomes?|Telomerase|Helicase|DNA polymerase alpha|Primase
3|Cell biology|Which cellular complex degrades proteins tagged with polyubiquitin chains?|Proteasome|Spliceosome|Signal recognition particle|Centrosome
3|Ecology|Which rule predicts that animals in colder climates tend to have shorter appendages?|Allen's rule|Gause's principle|Rensch's rule|Hamilton's rule
3|Evolution|Which term describes the evolution of similar traits in unrelated lineages under similar selection?|Convergent evolution|Genetic drift|Cladogenesis|Introgression
3|Biochemistry|Which TCA cycle enzyme is embedded in the inner mitochondrial membrane?|Succinate dehydrogenase|Citrate synthase|Aconitase|Fumarase
3|Microbiology|Which genus of bacteria is famously used to transfer genes into plants?|Agrobacterium|Clostridium|Staphylococcus|Lactobacillus
3|Zoology|Which invertebrates possess a feeding structure called a radula in most classes?|Molluscs|Annelids|Arthropods|Echinoderms
3|Development|What structure establishes the dorsal midline in early chordate development?|Notochord|Neural crest|Blastocoel|Yolk sac
4|Physiology|Which kidney cells detect sodium chloride concentration in the distal tubule?|Macula densa cells|Podocytes|Mesangial cells|Principal cells
4|Cell biology|Which small GTPase regulates nuclear import and export?|Ran|Ras|RhoA|Rab5
4|Botany|What is the name of the protein complex that forms the primary photosynthetic oxygen-evolving catalyst?|Photosystem II|Photosystem I|Cytochrome b6f|ATP synthase
4|Evolution|Which term describes a trait that evolved for one function and is co-opted for another?|Exaptation|Pleiotropy|Heterosis|Epistasis
4|Genetics|Which histone variant is characteristically found at active centromeres in humans?|CENP-A|H2A.Z|H3.3|H2AX
4|Microbiology|Which nitrogenase metal cofactor is typical of the most common form of nitrogen-fixing enzyme?|Molybdenum-iron|Copper-zinc|Nickel-cobalt|Manganese-calcium
4|Ecology|Which ecologist introduced the concept of island biogeography with E. O. Wilson?|Robert MacArthur|G. Evelyn Hutchinson|Rachel Carson|Charles Elton
4|Biochemistry|What is the immediate product of ribonucleotide reductase's reaction on ADP?|dADP|dATP|AMP|ATP
4|Zoology|Which arachnid order includes harvestmen or daddy longlegs?|Opiliones|Araneae|Scorpiones|Solifugae
4|Development|Which embryonic tissue gives rise to the adrenal medulla?|Neural crest|Endoderm|Intermediate mesoderm|Surface ectoderm
5|Physiology|Which mammalian protein mediates facilitated urea transport in red blood cells and carries the Kidd blood group antigens?|UT-B|AQP2|NKCC2|SGLT2
5|Cell biology|Which organelle membrane is enriched in the lipid cardiolipin?|Inner mitochondrial membrane|Nuclear envelope|Golgi membrane|Plasma membrane
5|Botany|Which enzyme initiates photorespiration by oxygenating ribulose-1,5-bisphosphate?|RuBisCO|PEP carboxylase|Nitrate reductase|Malate dehydrogenase
5|Evolution|What is the name of the hypothesis that species' evolutionary paths are constrained by their ancestral history?|Phylogenetic inertia|Red Queen hypothesis|Neutral theory|Competitive exclusion
5|Genetics|Which DNA repair pathway removes UV-induced pyrimidine dimers in humans?|Nucleotide excision repair|Base excision repair|Mismatch repair|Nonhomologous end joining
5|Microbiology|Which archaeal genus is widely known for producing bacteriorhodopsin?|Halobacterium|Methanobrevibacter|Sulfolobus|Pyrococcus
5|Ecology|Which diversity index is the exponential of Shannon entropy?|Hill number of order 1|Hill number of order 0|Simpson concentration|Species richness
5|Biochemistry|Which coenzyme is derived from vitamin B1 and used by transketolase?|Thiamine pyrophosphate|Pyridoxal phosphate|Biotin|Tetrahydrofolate
5|Zoology|Which extant monotreme genus contains the platypus?|Ornithorhynchus|Tachyglossus|Zaglossus|Macropus
5|Development|Which signaling molecule is encoded by the Drosophila gene hedgehog?|Hedgehog ligand|Wnt ligand|Notch receptor|BMP receptor
6|Physiology|Which ion channel mutation classically causes the human disorder familial hypokalemic periodic paralysis type 1?|CACNA1S|CFTR|KCNQ1|SCN5A
6|Botany|Which family includes the genus Welwitschia?|Welwitschiaceae|Cycadaceae|Pinaceae|Ginkgoaceae
6|Cell biology|Which protein is the catalytic core of Polycomb repressive complex 2 in mammals?|EZH2|BRCA1|SIRT1|DNMT1
6|Evolution|Which evolutionary biologist coined the term 'inclusive fitness' in the 1960s?|W. D. Hamilton|Sewall Wright|Ronald Fisher|Ernst Mayr
6|Genetics|Which bacterial restriction enzyme recognizes the sequence GAATTC?|EcoRI|HindIII|BamHI|PstI
6|Microbiology|Which bacterial species gave its name to the type II CRISPR-associated nuclease commonly called SpCas9?|Streptococcus pyogenes|Staphylococcus aureus|Streptococcus pneumoniae|Salmonella enterica
6|Ecology|Who originally described the paradox of the plankton in 1961?|G. Evelyn Hutchinson|Robert MacArthur|E. O. Wilson|Robert Paine
6|Biochemistry|Which amino acid residue in hemoglobin beta is replaced by valine in classical sickle-cell disease?|Glutamate|Glutamine|Aspartate|Lysine
6|Zoology|Which species is the only living representative of the order Rhynchocephalia?|Tuatara|Komodo dragon|Gharial|Green iguana
6|Development|Which Drosophila maternal-effect gene encodes a transcription factor concentrated at the anterior pole of the early embryo?|bicoid|nanos|torso|oskar
`.trim();
export const bank=raw.split('\n').map(line=>{const [level,category,question,correct,...wrong]=line.split('|');return {level:Number(level),category,question,correct,wrong,fact:question}});
