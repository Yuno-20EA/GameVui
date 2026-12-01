import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  validateSpec,
  type LevelSpec,
  type Skill,
} from '@ielts-quest/shared';

export interface BuiltInQuestMeta {
  readonly id: string;
  readonly bandTierLabel: string;
  readonly realmName: string;
  readonly guardianName: string;
  readonly featuredContextBadge?: string;
  readonly rawSpec: unknown;
}

const RAW_FIXTURE_QUESTS: readonly BuiltInQuestMeta[] = [
  {
    id: 'B45_URBAN_BIRDS',
    bandTierLabel: 'Band 4.5 - 5.0',
    realmName: 'Novice Citadel',
    guardianName: 'Distractor Imp',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 4.5,
      title: 'How Birds Survive and Adapt in Modern Cities',
      topicSummary:
        'Khám phá cách chim đô thị thay đổi cao độ tiếng hót, giờ hoạt động ban đêm và tận dụng hành lang cây xanh để thích nghi với tiếng ồn thành phố.',
      sourceText:
        '[A] Cities around the world are growing faster than ever before. Concrete buildings, busy asphalt roads, and tall glass towers are replacing natural green forests and open grasslands. While many wild animal species struggle to survive in these artificial human environments, certain bird species have shown surprising resilience and ability to adapt.\n\n[B] Recent scientific studies conducted in major metropolitan areas show that urban green spaces, such as public parks, community gardens, and tree-lined streets, play a crucial role in supporting local avian populations. Birds in urban centers often modify their natural behaviors to overcome new challenges. For instance, several songbird species have been observed singing at higher audio frequencies or during quieter nighttime hours to ensure their mating calls and territorial warnings are heard above the loud, continuous rumble of city traffic.\n\n[C] In addition to noise pollution, city birds must find dependable food sources and safe nesting locations. Urban birds frequently build nests using artificial materials, such as string, plastic ribbons, and insulation fibers. Urban planners and architects are now recognizing the ecological importance of green corridors—continuous pathways of vegetation that connect separate parks—allowing birds to travel safely across the urban landscape.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Most wild animal species find it easy to live in large modern cities.',
          answer: 'FALSE',
          explanation:
            'Đoạn A khẳng định nhiều loài động vật hoang dã chật vật để sinh tồn ("struggle to survive"), trái ngược hoàn toàn với "find it easy".',
          mistakeTip:
            'Từ "easy" trong câu hỏi đối lập trực tiếp với "struggle to survive" -> đáp án phải là FALSE, không phải TRUE hay NOT_GIVEN.',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'While many wild animal species struggle to survive in these artificial human environments, certain bird species have shown surprising resilience and ability to adapt.',
          },
        },
        {
          id: 'q2',
          type: 'short_answer',
          prompt:
            'What do continuous pathways of vegetation connecting city parks provide for birds? (Max 2 words)',
          maxWords: 2,
          answer: 'green corridors',
          explanation:
            'Đoạn C định nghĩa trực tiếp sau dấu gạch ngang: "green corridors—continuous pathways of vegetation that connect separate parks".',
          mistakeTip:
            'Chỉ nhập đúng 2 từ "green corridors" theo giới hạn Max 2 words; viết thêm từ khác sẽ vượt giới hạn từ.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'Urban planners and architects are now recognizing the ecological importance of green corridors—continuous pathways of vegetation that connect separate parks',
          },
        },
        {
          id: 'q3',
          type: 'gap_fill',
          prompt:
            'Some songbirds sing during quieter _____ hours so their calls can be heard over traffic.',
          maxWords: 1,
          answer: 'nighttime',
          explanation:
            'Cụm "during quieter nighttime hours" trong Đoạn B khớp trực tiếp với vị trí tính từ còn thiếu trước "hours".',
          mistakeTip:
            'Không nhầm sang "higher" (tính từ đứng trước "audio frequencies") hoặc viết dư từ.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'several songbird species have been observed singing at higher audio frequencies or during quieter nighttime hours',
          },
        },
      ],
    },
  },
  {
    id: 'B65_SHINKANSEN_MAGLEV',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Shinkansen Forge',
    guardianName: 'Heading Golem',
    featuredContextBadge: 'Context Sim · Chế tạo & Từ trường Maglev',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 6.5,
      title: "High-Speed Rail: Japan's Shinkansen & Maglev Engineering",
      topicSummary:
        'Mô phỏng quá trình chế tạo thân hợp kim nhôm hàn ma sát khuấy, thiết kế mũi chim bói cá giảm sóng áp suất hầm và cơ chế từ trường siêu dẫn SCMaglev.',
      sourceText:
        "[A] When Japan inaugurated the Tokaido Shinkansen in 1964, engineers faced a dual mechanical challenge: sustaining speeds above 200 kilometers per hour while shielding passengers from seismic tremors and aerodynamic drag. Modern Shinkansen trainsets achieve remarkable structural efficiency through double-skin hollow extrusions crafted from lightweight aluminum alloys. Rather than fastening body panels with traditional rivets that introduce fatigue points, manufacturing plants employ friction stir welding (FSW), a solid-state joining technique that blends metal seams seamlessly under intense localized pressure, reducing total carriage mass by roughly thirty percent.\n\n[B] As train velocities climbed past 300 kilometers per hour during the 1990s, conventional nose cones triggered an unexpected acoustic phenomenon: whenever a train plunged into a narrow mountain tunnel, compressed air surged ahead at the speed of sound, releasing a thunderous micro-pressure wave—commonly called a tunnel boom—at the far exit. Drawing inspiration from biomimicry, chief engineer Eiji Nakatsu modeled the 500-series and N700S nose profiles after the streamlined beak of the kingfisher, a bird capable of diving smoothly from air into water without creating a splash. Elongating the contoured nose cone to fifteen meters allowed airflow to part gradually, cutting tunnel pressure spikes by over forty percent while lowering electrical energy consumption.\n\n[C] Pushing passenger rail beyond 500 kilometers per hour required abandoning steel wheels and overhead catenary wires altogether in favor of Japan's Superconducting Maglev (SCMaglev) architecture. Inside bogies mounted beneath each carriage sit niobium-titanium superconducting electromagnets cooled to minus 269 degrees Celsius by liquid helium. At low departure speeds, the train rolls on retractable rubber tires; once acceleration surpasses 150 kilometers per hour, induced currents inside figure-eight levitation coils embedded along the concrete guideway sidewalls generate opposing magnetic fields, floating the entire train ten centimeters above the track surface without physical contact.\n\n[D] Forward propulsion in the SCMaglev relies on a Linear Synchronous Motor (LSM) integrated directly into the guideway walls. Trackside substations energize propulsion coils with alternating three-phase current, flipping magnetic polarity continuously ahead of and behind the onboard superconducting poles. Opposite poles pull the nose forward while like poles push from behind, locking the train onto a traveling magnetic wave whose velocity scales strictly with electrical frequency. Because friction is limited solely to aerodynamic resistance, the L0-series Maglev has recorded test speeds exceeding 603 kilometers per hour while maintaining whisper-quiet cabin stability.",
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'Traditional rivets are used to join modern Shinkansen aluminum body panels because they increase structural longevity.',
          answer: 'FALSE',
          explanation:
            'Đoạn A nói rõ nhà máy KHÔNG dùng đinh tán truyền thống ("Rather than fastening body panels with traditional rivets that introduce fatigue points") mà dùng hàn ma sát khuấy FSW.',
          mistakeTip:
            'Cẩn thận bẫy đảo chiều: câu hỏi nói dùng đinh tán để tăng độ bền, nhưng bài đọc khẳng định đinh tán gây điểm mỏi kim loại ("fatigue points") và bị thay thế.',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'Rather than fastening body panels with traditional rivets that introduce fatigue points, manufacturing plants employ friction stir welding (FSW)',
          },
        },
        {
          id: 'q2',
          type: 'tfng',
          prompt:
            'The kingfisher’s beak inspired the Shinkansen nose design because the bird enters water with minimal disturbance.',
          answer: 'TRUE',
          explanation:
            'Đoạn B khẳng định Eiji Nakatsu mô phỏng mỏ chim bói cá vì loài chim này lao từ không khí xuống nước mượt mà không tạo sóng bắn ("without creating a splash").',
          mistakeTip:
            '"without creating a splash" được paraphrase thành "with minimal disturbance" trong câu hỏi.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'chief engineer Eiji Nakatsu modeled the 500-series and N700S nose profiles after the streamlined beak of the kingfisher, a bird capable of diving smoothly from air into water without creating a splash.',
          },
        },
        {
          id: 'q3',
          type: 'tfng',
          prompt:
            'Eiji Nakatsu personally patented the liquid helium cooling mechanism used inside SCMaglev bogies.',
          answer: 'NOT_GIVEN',
          explanation:
            'Bài đọc chỉ nhắc Eiji Nakatsu thiết kế mũi tàu ở Đoạn B và heli lỏng làm lạnh nam châm ở Đoạn C, hoàn toàn KHÔNG đề cập việc ông đăng ký bằng sáng chế hệ thống làm lạnh.',
          mistakeTip:
            'Đừng tự suy diễn chỉ vì cả hai tên/khái niệm đều xuất hiện trong bài. Không có thông tin về "patented" -> chọn NOT_GIVEN.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'Inside bogies mounted beneath each carriage sit niobium-titanium superconducting electromagnets cooled to minus 269 degrees Celsius by liquid helium.',
          },
        },
        {
          id: 'q4',
          type: 'match_heading',
          prompt: 'Choose the most suitable heading for Paragraph B.',
          paragraphRef: 'Paragraph B',
          headings: [
            'i. Solving tunnel air-pressure noise through biomimicry',
            'ii. Replacing steel tracks with superconducting sidewalls',
            'iii. Reducing carriage weight with hollow aluminum alloys',
            'iv. Reaching 603 km/h using alternating guideway polarity',
          ],
          answer: 'i. Solving tunnel air-pressure noise through biomimicry',
          explanation:
            'Toàn bộ Đoạn B tập trung vào hiện tượng tiếng nổ đường hầm (tunnel boom / micro-pressure wave) và giải pháp mô phỏng sinh học từ mỏ chim bói cá.',
          mistakeTip:
            'Các tiêu đề ii, iii, iv là ý chính của các đoạn C, A, D — không phải trọng tâm của Đoạn B.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'Drawing inspiration from biomimicry, chief engineer Eiji Nakatsu modeled the 500-series and N700S nose profiles after the streamlined beak of the kingfisher',
          },
        },
        {
          id: 'q5',
          type: 'match_heading',
          prompt: 'Choose the most suitable heading for Paragraph D.',
          paragraphRef: 'Paragraph D',
          headings: [
            'i. Alternating electromagnetic wave propulsion',
            'ii. Early seismic protection in 1964',
            'iii. Retractable tire operation at low speeds',
            'iv. Aerodynamic benefits of a fifteen-meter nose',
          ],
          answer: 'i. Alternating electromagnetic wave propulsion',
          explanation:
            'Đoạn D mô tả chi tiết động cơ đồng bộ tuyến tính (LSM) đảo cực liên tục tạo sóng từ trường đẩy tàu tiến lên.',
          mistakeTip:
            'Đừng bị đánh lừa bởi chi tiết bánh cao su (Đoạn C) hay mũi dài 15m (Đoạn B).',
          evidence: {
            ref: 'Paragraph D',
            exactQuote:
              'Trackside substations energize propulsion coils with alternating three-phase current, flipping magnetic polarity continuously ahead of and behind the onboard superconducting poles.',
          },
        },
        {
          id: 'q6',
          type: 'match_info',
          prompt:
            'Which paragraph specifies the exact threshold speed at which a Maglev train lifts off the track?',
          paragraphLabels: ['Paragraph A', 'Paragraph B', 'Paragraph C', 'Paragraph D'],
          answer: 'Paragraph C',
          explanation:
            'Đoạn C nêu rõ ngưỡng tốc độ 150 km/h để cuộn dây hình số 8 tạo lực nâng tàu cách ray 10 cm.',
          mistakeTip:
            'Đoạn B (300 km/h) và Đoạn D (603 km/h) cũng có số tốc độ nhưng không phải ngưỡng bắt đầu nâng từ trường.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'once acceleration surpasses 150 kilometers per hour, induced currents inside figure-eight levitation coils embedded along the concrete guideway sidewalls generate opposing magnetic fields, floating the entire train ten centimeters above the track surface',
          },
        },
        {
          id: 'q7',
          type: 'gap_fill',
          prompt:
            'Friction stir welding reduces the overall weight of Shinkansen carriages by approximately _____ percent.',
          maxWords: 1,
          answer: 'thirty',
          acceptedAnswers: ['30'],
          explanation:
            'Đoạn A ghi "reducing total carriage mass by roughly thirty percent" ("approximately" đồng nghĩa với "roughly").',
          mistakeTip:
            'Cẩn thận không điền số 40 (đây là mức giảm xung áp suất hầm ở Đoạn B).',
          evidence: {
            ref: 'Paragraph A',
            exactQuote: 'reducing total carriage mass by roughly thirty percent.',
          },
        },
        {
          id: 'q8',
          type: 'gap_fill',
          prompt:
            'SCMaglev coils are cooled down to minus 269 degrees Celsius using liquid _____.',
          maxWords: 1,
          answer: 'helium',
          explanation:
            'Đoạn C nêu rõ nam châm siêu dẫn được làm lạnh bằng khí heli hóa lỏng ("cooled to minus 269 degrees Celsius by liquid helium").',
          mistakeTip:
            'Vì chữ "liquid" đã nằm trước chỗ trống, chỉ điền 1 từ "helium".',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'superconducting electromagnets cooled to minus 269 degrees Celsius by liquid helium.',
          },
        },
        {
          id: 'q9',
          type: 'mcq',
          prompt:
            'How does the Linear Synchronous Motor (LSM) propel the SCMaglev train forward?',
          options: [
            'A. By spinning steel drive axles against electrified rails',
            'B. By reversing magnetic polarity continuously in guideway coils',
            'C. By blowing compressed tunnel air behind the carriages',
            'D. By engaging retractable rubber tires at 500 km/h',
          ],
          answer: 'B. By reversing magnetic polarity continuously in guideway coils',
          explanation:
            'Đoạn D giải thích dòng điện xoay chiều 3 pha đảo cực từ liên tục ở các cuộn dây dẫn hướng giúp cực khác dấu kéo phía trước và cực cùng dấu đẩy phía sau.',
          mistakeTip:
            'Bánh cao su chỉ dùng ở tốc độ thấp dưới 150 km/h (lựa chọn D sai). Tàu Maglev cũng không dùng trục thép chạm ray (lựa chọn A sai).',
          evidence: {
            ref: 'Paragraph D',
            exactQuote:
              'Trackside substations energize propulsion coils with alternating three-phase current, flipping magnetic polarity continuously ahead of and behind the onboard superconducting poles.',
          },
        },
        {
          id: 'q10',
          type: 'short_answer',
          prompt:
            'What is the only type of friction acting against an SCMaglev train once it is levitating? (Max 2 words)',
          maxWords: 2,
          answer: 'aerodynamic resistance',
          acceptedAnswers: ['air resistance'],
          explanation:
            'Đoạn D chỉ rõ khi không còn tiếp xúc ray, lực cản duy nhất còn lại là lực cản khí động học ("Because friction is limited solely to aerodynamic resistance").',
          mistakeTip:
            'Chú ý giới hạn Max 2 words và từ khóa chính xác trong câu cuối Đoạn D.',
          evidence: {
            ref: 'Paragraph D',
            exactQuote: 'Because friction is limited solely to aerodynamic resistance',
          },
        },
      ],
    },
  },
  {
    id: 'B65_COGNITIVE_FATIGUE',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Adept Sanctuary',
    guardianName: 'Heading Golem',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 6.5,
      title: 'Cognitive Fatigue and Economic Decision-Making',
      topicSummary:
        'Phân tích thí nghiệm 90 phút N-back chứng minh mệt mỏi nhận thức làm tăng tính thất thường khi ra quyết định thay vì khiến người ta thận trọng hơn.',
      sourceText:
        '[A] In contemporary knowledge-based economies, professionals are regularly required to sustain high levels of focused mental effort over prolonged periods. While physical exhaustion has been extensively cataloged, the subtle mechanisms through which sustained cognitive exertion destabilizes rational decision-making remain an active domain of inquiry.\n\n[B] An empirical investigation published in PLOS ONE by Mullette-Gillman and colleagues sought to examine how prolonged mental engagement modulates economic risk preferences. One cohort completed ninety minutes of intensive working memory challenges (the demanding N-back task), while a control group engaged in passive, non-taxing activities, such as viewing nature documentaries.\n\n[C] Contrary to the initial hypothesis that cognitive exhaustion would systematically induce extreme risk aversion, the empirical data revealed that cognitive fatigue significantly escalated intra-individual choice variability. Fatigued subjects did not simply make more conservative choices; rather, their decision-making strategies became erratic and inconsistent across repeated trials.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'The study found that mentally fatigued participants consistently made safer, more conservative choices.',
          answer: 'FALSE',
          explanation:
            'Đoạn C bác bỏ giả thuyết ban đầu: người mệt mỏi không chọn an toàn hơn mà trở nên thất thường và thiếu nhất quán ("erratic and inconsistent").',
          mistakeTip:
            'Cẩn thận bị đánh lừa bởi cụm "initial hypothesis" (giả thuyết ban đầu) — dữ liệu thực nghiệm chứng minh ngược lại.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'Fatigued subjects did not simply make more conservative choices; rather, their decision-making strategies became erratic and inconsistent across repeated trials.',
          },
        },
        {
          id: 'q2',
          type: 'mcq',
          prompt: 'What activity was assigned to the control group during the experiment?',
          options: [
            'A. Performing the ninety-minute N-back task',
            'B. Viewing nature documentaries',
            'C. Diagnosing complex medical cases',
            'D. Evaluating stock fluctuations',
          ],
          answer: 'B. Viewing nature documentaries',
          explanation:
            'Đoạn B nêu rõ nhóm đối chứng tham gia hoạt động nhẹ nhàng như xem phim tài liệu thiên nhiên ("viewing nature documentaries").',
          mistakeTip:
            'Phương án A là nhiệm vụ của nhóm thử nghiệm (cohort), không phải nhóm đối chứng (control group).',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'while a control group engaged in passive, non-taxing activities, such as viewing nature documentaries.',
          },
        },
        {
          id: 'q3',
          type: 'match_heading',
          prompt: 'Select the best heading for Paragraph B.',
          paragraphRef: 'Paragraph B',
          headings: [
            'i. Experimental design and group tasks',
            'ii. Financial markets in modern economies',
            'iii. Unexpected inconsistency in fatigued choices',
          ],
          answer: 'i. Experimental design and group tasks',
          explanation:
            'Đoạn B mô tả thiết kế nghiên cứu (nhóm làm N-back 90 phút và nhóm đối chứng xem phim).',
          mistakeTip:
            'Tiêu đề iii là kết quả nghiên cứu nằm ở Đoạn C.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'One cohort completed ninety minutes of intensive working memory challenges (the demanding N-back task), while a control group engaged in passive, non-taxing activities',
          },
        },
        {
          id: 'q4',
          type: 'match_info',
          prompt: 'Which paragraph mentions a contrast between physical exhaustion and mental exertion?',
          paragraphLabels: ['Paragraph A', 'Paragraph B', 'Paragraph C'],
          answer: 'Paragraph A',
          explanation:
            'Đoạn A đối chiếu giữa mệt mỏi thể chất ("physical exhaustion") đã được nghiên cứu kỹ và gắng sức nhận thức ("sustained cognitive exertion").',
          mistakeTip:
            'Dùng mệnh đề tương phản bắt đầu bằng "While..." để định vị nhanh thông tin ở Đoạn A.',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'While physical exhaustion has been extensively cataloged, the subtle mechanisms through which sustained cognitive exertion destabilizes rational decision-making remain an active domain of inquiry.',
          },
        },
      ],
    },
  },
  {
    id: 'B55_RENEWABLE_MICROGRIDS',
    bandTierLabel: 'Band 5.5 - 6.0',
    realmName: 'Apprentice Groves',
    guardianName: 'Void of Not Given',
    featuredContextBadge: 'Context Sim · Năng lượng & Lưu trữ Pin',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 5.5,
      title: 'Solar Microgrids and Community Energy Storage',
      topicSummary:
        'Mô phỏng cơ chế phát điện mặt trời cục bộ, điều phối tải bằng cụm pin lithium cộng đồng và giảm thất thoát truyền tải đường dài.',
      sourceText:
        '[A] Rural coastal towns located far from national power plants frequently suffer voltage drops and prolonged blackouts during severe storms. To strengthen energy resilience, regional engineers are deploying solar microgrids—localized electricity networks capable of disconnecting from the central utility grid and operating independently.\n\n[B] During daylight hours, rooftop photovoltaic panels convert sunlight into direct current, which smart inverters transform for household appliances. Excess daytime electricity is routed into shared lithium-iron-phosphate (LFP) battery banks instead of being wasted. Engineers favor LFP chemistry over older lead-acid batteries because LFP units tolerate thousands of charge cycles without overheating.\n\n[C] After sunset, automated energy-management controllers discharge the stored reserves seamlessly within twenty milliseconds of a main-grid failure, keeping hospitals and water pumps active. Moreover, generating power near consumers eliminates the eight-percent energy loss typical of high-voltage transmission lines stretching across rural terrain.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Solar microgrids can continue running even when disconnected from the national grid.',
          answer: 'TRUE',
          explanation:
            'Đoạn A nói rõ microgrid có khả năng ngắt kết nối khỏi lưới điện trung tâm và vận hành độc lập ("operating independently").',
          mistakeTip: '"operating independently" đồng nghĩa với "continue running when disconnected".',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'localized electricity networks capable of disconnecting from the central utility grid and operating independently.',
          },
        },
        {
          id: 'q2',
          type: 'tfng',
          prompt: 'Lead-acid batteries outperform LFP units in resisting heat across thousands of charge cycles.',
          answer: 'FALSE',
          explanation:
            'Đoạn B khẳng định điều ngược lại: kỹ sư chọn LFP vì chúng chịu được hàng nghìn chu kỳ sạc mà không quá nhiệt so với ắc quy chì-axit cũ.',
          mistakeTip: 'Đảo ngược hai chủ thể (LFP vs lead-acid) là bẫy cực kỳ phổ biến trong TFNG.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'Engineers favor LFP chemistry over older lead-acid batteries because LFP units tolerate thousands of charge cycles without overheating.',
          },
        },
        {
          id: 'q3',
          type: 'tfng',
          prompt: 'All rural towns in Japan have already replaced national grids with solar microgrids.',
          answer: 'NOT_GIVEN',
          explanation:
            'Đoạn văn chỉ nói các kỹ sư đang triển khai microgrid tại các thị trấn ven biển nông thôn nói chung, không đề cập Nhật Bản hay "tất cả thị trấn".',
          mistakeTip: 'Thông tin cực đoan như "All... in Japan" không xuất hiện trong bài -> NOT_GIVEN.',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'regional engineers are deploying solar microgrids—localized electricity networks capable of disconnecting from the central utility grid',
          },
        },
        {
          id: 'q4',
          type: 'gap_fill',
          prompt: 'Smart _____ convert direct current from solar panels into electricity usable by households.',
          maxWords: 1,
          answer: 'inverters',
          explanation:
            'Đoạn B nêu rõ "smart inverters transform for household appliances".',
          mistakeTip: 'Chú ý danh từ số nhiều "inverters" để khớp với động từ "convert".',
          evidence: {
            ref: 'Paragraph B',
            exactQuote: 'which smart inverters transform for household appliances.',
          },
        },
        {
          id: 'q5',
          type: 'short_answer',
          prompt: 'How quickly do controllers activate battery reserves when the main grid fails? (Max 2 words)',
          maxWords: 2,
          answer: 'twenty milliseconds',
          acceptedAnswers: ['20 milliseconds'],
          explanation:
            'Đoạn C nêu rõ tốc độ kích hoạt dự phòng: "within twenty milliseconds of a main-grid failure".',
          mistakeTip: 'Không cần viết giới từ "within" để không vượt quá 2 từ.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'discharge the stored reserves seamlessly within twenty milliseconds of a main-grid failure',
          },
        },
        {
          id: 'q6',
          type: 'mcq',
          prompt: 'Why does generating electricity locally reduce energy waste?',
          options: [
            'A. It removes the need for rooftop photovoltaic panels',
            'B. It avoids the eight-percent loss from long high-voltage lines',
            'C. It prevents households from running appliances at night',
            'D. It replaces water pumps with manual generators',
          ],
          answer: 'B. It avoids the eight-percent loss from long high-voltage lines',
          explanation:
            'Đoạn C chỉ ra phát điện gần nơi tiêu thụ giúp loại bỏ 8% tổn thất trên đường dây cao thế truyền tải xa.',
          mistakeTip: 'Kiểm tra số liệu "eight-percent energy loss" ở câu cuối Đoạn C.',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'eliminates the eight-percent energy loss typical of high-voltage transmission lines stretching across rural terrain.',
          },
        },
      ],
    },
  },
  {
    id: 'B75_NEURAL_NETWORKS',
    bandTierLabel: 'Band 7.5 - 8.0+',
    realmName: 'Grandmaster Spire',
    guardianName: 'Titan of Syntax',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 8.0,
      title: 'Artificial Neural Networks & Cortical Computation',
      topicSummary:
        'So sánh thuật toán lan truyền ngược phi sinh học trong AI với cơ chế học cục bộ STDP và mã hóa dự đoán (Predictive Coding) trong vỏ não động vật có vú.',
      sourceText:
        '[A] Deep artificial neural networks exhibit remarkable proficiency in narrow pattern recognition tasks, yet substantial divergence persists between computational deep learning paradigms and biological cortical computation. Biologists emphasize that deep backpropagation is biologically implausible due to the non-local transmission of weight updates and strict temporal symmetry between forward and backward passes.\n\n[B] In mammalian neocortices, synaptic plasticity operates under decentralized, local learning rules such as Spike-Timing-Dependent Plasticity (STDP). Recent interdisciplinary investigations explore predictive coding architectures as biologically feasible alternatives, postulating that cortical hierarchies generate top-down predictions reconciled against bottom-up sensory discrepancy signals.\n\n[C] Energy efficiency constitutes another stark divide between silicon processors and biological brains. While training a frontier artificial transformer can consume megawatt-hours of electrical power across specialized GPU clusters, the human neocortex performs continuous multimodal inference on roughly twenty watts—less energy than a standard household incandescent bulb.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'Backpropagation closely replicates how human brain synapses transmit weight updates.',
          answer: 'FALSE',
          explanation:
            'Đoạn A khẳng định backpropagation không khả thi về mặt sinh học ("biologically implausible") do cơ chế truyền trọng số phi cục bộ.',
          mistakeTip: '"biologically implausible" trái nghĩa trực tiếp với "closely replicates human brain synapses".',
          evidence: {
            ref: 'Paragraph A',
            exactQuote:
              'Biologists emphasize that deep backpropagation is biologically implausible due to the non-local transmission of weight updates',
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt:
            'In mammalian neocortices, synaptic plasticity relies on decentralized and _____ learning rules.',
          maxWords: 1,
          answer: 'local',
          explanation:
            'Đoạn B viết nguyên văn: "operates under decentralized, local learning rules".',
          mistakeTip: 'Không nhầm sang "biological" hoặc "predictive".',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'synaptic plasticity operates under decentralized, local learning rules such as Spike-Timing-Dependent Plasticity (STDP)',
          },
        },
        {
          id: 'q3',
          type: 'mcq',
          prompt: 'According to predictive coding theories, how do cortical hierarchies process sensory input?',
          options: [
            'A. They synchronize forward and backward GPU clock cycles',
            'B. They compare top-down predictions with bottom-up sensory errors',
            'C. They disable synaptic plasticity during inference',
            'D. They broadcast weight updates globally across all neurons',
          ],
          answer: 'B. They compare top-down predictions with bottom-up sensory errors',
          explanation:
            'Đoạn B mô tả vỏ não tạo dự đoán từ trên xuống và đối chiếu với tín hiệu sai lệch cảm giác từ dưới lên ("reconciled against bottom-up sensory discrepancy signals").',
          mistakeTip: '"discrepancy signals" được paraphrase thành "sensory errors" trong đáp án B.',
          evidence: {
            ref: 'Paragraph B',
            exactQuote:
              'cortical hierarchies generate top-down predictions reconciled against bottom-up sensory discrepancy signals.',
          },
        },
        {
          id: 'q4',
          type: 'short_answer',
          prompt: 'Approximately how many watts does the human neocortex use for continuous inference? (Max 2 words)',
          maxWords: 2,
          answer: 'twenty watts',
          acceptedAnswers: ['20 watts'],
          explanation:
            'Đoạn C nêu rõ mức tiêu thụ điện năng của vỏ não người là khoảng 20 watt ("roughly twenty watts").',
          mistakeTip: 'Cần cả đơn vị "watts" để trả lời đầy đủ cho câu hỏi "how many watts".',
          evidence: {
            ref: 'Paragraph C',
            exactQuote: 'performs continuous multimodal inference on roughly twenty watts',
          },
        },
      ],
    },
  },
  {
    id: 'B55_WETLAND_PEATLANDS',
    bandTierLabel: 'Band 5.5 - 6.0',
    realmName: 'Emerald Mire Sanctuary',
    guardianName: 'Void of Not Given',
    featuredContextBadge: 'Context Sim · Khóa Carbon Đất Than Bùn',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 5.5,
      title: 'The Ecological Significance of Wetland Peatlands',
      topicSummary:
        'Mô phỏng đóng cống ngăn thoát thủy, phủ thảm rêu Sphagnum yếm khí và giữ mực nước ngầm để khóa lượng carbon gấp đôi toàn bộ rừng thế giới.',
      sourceText:
        '[A] Peatlands cover roughly three percent of Earth land area yet store twice as much carbon as all forests combined. Waterlogged anoxic conditions dramatically slow down plant decomposition, building thick layers of organic peat over centuries.\n\n[B] Sphagnum mosses act as ecosystem engineers across northern peat bogs, holding over twenty times their dry weight in water and creating acidic, oxygen-poor layers beneath the living carpet.\n\n[C] However, agricultural drainage exposes subsurface carbon to oxygen and releases stored greenhouse gases back into the atmosphere. Re-wetting drained mires restores anaerobic stability and halts ongoing carbon oxidation.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Peatlands store less carbon than all of the world’s forests combined.',
          answer: 'FALSE',
          explanation:
            'Đoạn A khẳng định đất than bùn tuy chỉ chiếm ~3% diện tích đất liền nhưng dự trữ lượng carbon gấp đôi toàn bộ rừng cộng lại ("store twice as much carbon as all forests combined").',
          mistakeTip: 'Chú ý từ trái nghĩa: "less carbon" trong câu hỏi đối lập với "twice as much carbon".',
          evidence: {
            ref: 'Paragraph A',
            exactQuote: 'store twice as much carbon as all forests combined',
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt: 'Waterlogged anoxic conditions greatly slow down plant _____.',
          maxWords: 1,
          answer: 'decomposition',
          explanation:
            'Đoạn A nêu trực tiếp điều kiện ngập nước thiếu oxy làm chậm đáng kể quá trình phân hủy thực vật ("slow down plant decomposition").',
          mistakeTip: 'Chỉ điền 1 danh từ "decomposition" theo giới hạn Max 1 word.',
          evidence: {
            ref: 'Paragraph A',
            exactQuote: 'Waterlogged anoxic conditions dramatically slow down plant decomposition',
          },
        },
        {
          id: 'q3',
          type: 'mcq',
          prompt: 'What happens when peatlands are drained for agriculture?',
          options: [
            'A. Sphagnum mosses absorb twenty times more carbon instantly',
            'B. Buried carbon meets oxygen and escapes as greenhouse gases',
            'C. Peat thickness expands rapidly over a few decades',
          ],
          answer: 'B. Buried carbon meets oxygen and escapes as greenhouse gases',
          explanation:
            'Đoạn C cảnh báo việc tiêu thoát nước nông nghiệp làm tầng carbon tiếp xúc với oxy và giải phóng khí nhà kính trở lại khí quyển.',
          mistakeTip: 'Đừng nhầm tác dụng của rêu Sphagnum (Đoạn B) với hệ quả thoát nước (Đoạn C).',
          evidence: {
            ref: 'Paragraph C',
            exactQuote:
              'agricultural drainage exposes subsurface carbon to oxygen and releases stored greenhouse gases back into the atmosphere.',
          },
        },
      ],
    },
  },
  {
    id: 'B55_CAMPUS_ARCHIVE_MAP',
    bandTierLabel: 'Band 5.5 - 6.0',
    realmName: 'Apprentice Groves',
    guardianName: 'Void of Not Given',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'listening',
      targetBand: 5.5,
      title: 'Orientation Tour: The Ancient Manuscripts Wing',
      topicSummary:
        'Định vị sơ đồ mặt bằng khu lưu trữ bản thảo cổ theo hướng la bàn Bắc – Đông và phân khu phòng phục chế.',
      sourceText:
        '[Audio Transcript] Welcome everyone to the Ancient Manuscripts Wing. Directly to the north of the entrance hall sits the Conservation Lab, where delicate parchment scrolls are restored. To the east beside the courtyard fountain, you will find the Reading Alcove equipped with quiet study desks.',
      questions: [
        {
          id: 'q1',
          type: 'map_label',
          prompt: 'Which room is located directly to the north of the entrance hall?',
          hotspotId: 'NORTH_HALL',
          options: ['Conservation Lab', 'Reading Alcove', 'Rare Books Vault'],
          answer: 'Conservation Lab',
          explanation:
            'Hướng dẫn viên nói rõ phía bắc sảnh vào ("Directly to the north of the entrance hall") là Conservation Lab.',
          mistakeTip:
            'Reading Alcove nằm ở phía Đông cạnh đài phun nước, không phải phía Bắc.',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote: 'Directly to the north of the entrance hall sits the Conservation Lab',
          },
        },
        {
          id: 'q2',
          type: 'tfng',
          prompt: 'The Reading Alcove is situated beside a courtyard fountain.',
          answer: 'TRUE',
          explanation:
            'Bản ghi âm nói: "To the east beside the courtyard fountain, you will find the Reading Alcove".',
          mistakeTip:
            'Kiểm tra giới từ "beside" khớp trực tiếp với vị trí trong câu hỏi.',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote:
              'To the east beside the courtyard fountain, you will find the Reading Alcove',
          },
        },
      ],
    },
  },
  {
    id: 'B60_LISTENING_MAGLEV_LAB',
    bandTierLabel: 'Band 6.0 - 6.5',
    realmName: 'Shinkansen Sound Hall',
    guardianName: 'Echo Arbiter',
    featuredContextBadge: 'Context Sim · Triển lãm Từ trường Maglev',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'listening',
      targetBand: 6.0,
      title: 'Guided Audio Tour: Tokyo Maglev Propulsion Exhibit',
      topicSummary:
        'Nghe hướng dẫn viên giới thiệu mô hình thử nghiệm tàu Maglev tại Tokyo, phân khu trưng bày nam châm siêu dẫn và cơ chế giảm tiếng ồn hầm.',
      sourceText:
        "[Audio Transcript] Good morning engineers and visitors, welcome to the Tokyo High-Speed Rail Exhibit. Directly ahead in the North Bay stands our full-scale aluminum nose cone model, sculpted like a kingfisher beak to cut tunnel air-pressure noise. Over in the West Wing, you can inspect the cryogenic chamber that cools superconducting magnets down to minus 269 degrees Celsius using liquid helium. Remember that below 150 kilometers per hour, the train relies on rubber wheels; once it passes 150, opposing magnetic fields lift the carriage ten centimeters above the concrete guideway. Finally, stop by the Interactive Console on the East Wall to test how three-phase alternating current flips coil polarity and accelerates the train smoothly to 500 kilometers per hour.",
      questions: [
        {
          id: 'q1',
          type: 'map_label',
          prompt: 'Where is the full-scale aerodynamic nose cone model displayed?',
          hotspotId: 'NORTH_BAY',
          options: ['North Bay', 'West Wing', 'East Wall'],
          answer: 'North Bay',
          explanation:
            'Hướng dẫn viên chỉ rõ mô hình mũi tàu kích thước thật đặt ngay phía trước tại North Bay.',
          mistakeTip:
            'West Wing trưng bày buồng làm lạnh siêu dẫn, còn East Wall đặt bảng điều khiển tương tác.',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote: 'Directly ahead in the North Bay stands our full-scale aluminum nose cone model',
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt: 'Below 150 km/h, the Maglev carriage travels on _____ wheels.',
          maxWords: 1,
          answer: 'rubber',
          explanation:
            'Audio nêu rõ dưới 150 km/h, tàu chạy trên bánh cao su ("relies on rubber wheels").',
          mistakeTip: 'Đừng điền "steel" — Maglev loại bỏ bánh thép truyền thống.',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote: 'below 150 kilometers per hour, the train relies on rubber wheels',
          },
        },
        {
          id: 'q3',
          type: 'short_answer',
          prompt: 'How high above the concrete guideway does the carriage float once levitation engages? (Max 2 words)',
          maxWords: 2,
          answer: 'ten centimeters',
          acceptedAnswers: ['10 centimeters', '10 cm'],
          explanation:
            'Từ trường đẩy nâng toa tàu cách bề mặt đường dẫn bê tông 10 cm ("ten centimeters").',
          mistakeTip: 'Ghi rõ đơn vị "centimeters" theo câu hỏi "How high".',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote: 'opposing magnetic fields lift the carriage ten centimeters above the concrete guideway.',
          },
        },
        {
          id: 'q4',
          type: 'mcq',
          prompt: 'What is located inside the West Wing of the exhibit?',
          options: [
            'A. The cryogenic chamber for superconducting magnets',
            'B. The three-phase alternating current console',
            'C. The kingfisher aerodynamic wind tunnel',
          ],
          answer: 'A. The cryogenic chamber for superconducting magnets',
          explanation:
            'Hướng dẫn viên mời khách rẽ sang West Wing để quan sát buồng làm lạnh siêu dẫn bằng heli lỏng.',
          mistakeTip: 'Đừng nhầm với East Wall (bảng điều khiển dòng xoay chiều 3 pha).',
          evidence: {
            ref: 'Audio Transcript',
            exactQuote:
              'Over in the West Wing, you can inspect the cryogenic chamber that cools superconducting magnets down to minus 269 degrees Celsius',
          },
        },
      ],
    },
  },
  {
    id: 'B60_WRITING_AUTOMATION',
    bandTierLabel: 'Band 6.0 - 6.5',
    realmName: 'Tower of Rhetoric',
    guardianName: 'Syntax Sovereign',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'writing',
      writingTaskType: 'task2',
      targetBand: 6.0,
      title: 'Automation and Future Employment',
      sourceText:
        'In many nations, artificial intelligence and robotics are rapidly replacing traditional human labor in manufacturing, logistics, and data analysis. Some economists argue that this shift will stimulate broader economic growth and spawn new industries, whereas others caution that widespread technological displacement threatens to deepen social inequality. Discuss both views and give your own opinion.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'The prompt notes that artificial intelligence and robotics are replacing traditional human labor.',
          answer: 'TRUE',
          evidence: {
            ref: 'Writing Task 2 Prompt',
            exactQuote:
              'artificial intelligence and robotics are rapidly replacing traditional human labor in manufacturing, logistics, and data analysis',
          },
        },
      ],
    },
  },
  {
    id: 'B65_WRITING_RENEWABLE_CHART',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Observatory of Trends',
    guardianName: 'Heading Golem',
    featuredContextBadge: 'Task 1 · Interactive SVG Chart & Translation Game',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'writing',
      writingTaskType: 'task1',
      targetBand: 6.5,
      title: 'Task 1: Global Renewable Energy Share (2015–2025)',
      topicSummary:
        'Phân tích biểu đồ đường tăng trưởng điện Mặt trời, Gió và Thủy điện giai đoạn 2015–2025, viết Overview và so sánh số liệu chuẩn Band 6.5+.',
      sourceText:
        'The line chart illustrates the percentage share of electricity generated by three renewable sources—Solar PV, Wind Power, and Hydropower—across OECD grids between 2015 and 2025. Summarize the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt:
            'The Task 1 prompt requires summarizing main features and making relevant comparisons across three renewable sources.',
          answer: 'TRUE',
          evidence: {
            ref: 'Writing Task 1 Prompt',
            exactQuote:
              'Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
          },
        },
      ],
    },
  },
  {
    id: 'B65_SPEAKING_CLIMATE_ACTION',
    bandTierLabel: 'Band 6.5 - 7.0',
    realmName: 'Colosseum of Resonance',
    guardianName: 'Echo Arbiter',
    rawSpec: {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'speaking',
      targetBand: 6.5,
      title: 'Local Environmental Conservation Initiatives',
      sourceText:
        'Describe an environmental project or community initiative that has made a positive impact in your hometown or neighborhood. You should say: what the initiative was, who organized it, what challenges were encountered, and explain why this project was significant for the community.',
      questions: [
        {
          id: 'q1',
          type: 'short_answer',
          prompt:
            'What kind of community initiative does this cue card ask you to describe? (Max 3 words)',
          maxWords: 3,
          answer: 'an environmental project',
          evidence: {
            ref: 'Speaking Cue Card',
            exactQuote: 'Describe an environmental project or community initiative',
          },
        },
      ],
    },
  },
];

export interface ValidatedBuiltInQuest {
  readonly meta: Omit<BuiltInQuestMeta, 'rawSpec'>;
  readonly spec: LevelSpec;
}

export function deriveQuestMeta(spec: LevelSpec, id: string): Omit<BuiltInQuestMeta, 'rawSpec'> {
  const band = spec.targetBand;
  const bandTierLabel =
    band >= 7.5
      ? 'Band 7.5 - 8.0+'
      : band >= 6.5
        ? 'Band 6.5 - 7.0'
        : band >= 5.5
          ? 'Band 5.5 - 6.0'
          : 'Band 4.5 - 5.0';

  if (spec.skill === 'writing') {
    return {
      id,
      bandTierLabel,
      realmName: 'Tower of Rhetoric',
      guardianName: band >= 7.5 ? 'Titan of Syntax' : 'Syntax Sovereign',
    };
  }
  if (spec.skill === 'speaking') {
    return {
      id,
      bandTierLabel,
      realmName: 'Colosseum of Resonance',
      guardianName: 'Echo Arbiter',
    };
  }

  const realmName =
    band >= 7.5
      ? 'Grandmaster Spire'
      : band >= 6.5
        ? 'Adept Sanctuary'
        : band >= 5.5
          ? 'Apprentice Groves'
          : 'Novice Citadel';

  const guardianName =
    band >= 7.5
      ? 'Titan of Syntax'
      : band >= 6.5
        ? 'Heading Golem'
        : band >= 5.5
          ? 'Void of Not Given'
          : 'Distractor Imp';

  return {
    id,
    bandTierLabel,
    realmName,
    guardianName,
  };
}

export function getValidatedBuiltInQuests(skill?: Skill): readonly ValidatedBuiltInQuest[] {
  const results: ValidatedBuiltInQuest[] = [];
  for (const item of RAW_FIXTURE_QUESTS) {
    const validated = validateSpec(item.rawSpec);
    if (!validated.ok) {
      continue;
    }
    if (skill !== undefined && validated.spec.skill !== skill) {
      continue;
    }
    results.push({
      meta: {
        id: item.id,
        bandTierLabel: item.bandTierLabel,
        realmName: item.realmName,
        guardianName: item.guardianName,
        ...(item.featuredContextBadge !== undefined
          ? { featuredContextBadge: item.featuredContextBadge }
          : {}),
      },
      spec: validated.spec,
    });
  }
  return results;
}
