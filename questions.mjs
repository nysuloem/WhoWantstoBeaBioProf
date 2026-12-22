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
export const bank=raw.split('\n').map(line=>{const [level,category,question,correct,...wrong]=line.split('|');return {level:Number(level),category,question,correct,wrong,fact:question}});
