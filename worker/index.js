/* Máy chủ trung gian cho Trợ lý Tilo (dùng Cloudflare Workers AI, miễn phí theo hạn mức ngày) — © 2026 Học TOCFL cùng Thịnh & Loan
   Chỉ cho phép trang web của bạn gọi, giới hạn độ dài và số lần gọi. */

const SYS_TRANSLATE = `Bạn là từ điển Hán–Việt chuyên cho người học TOCFL (tiếng Quan thoại Đài Loan).
Quy tắc:
- Chữ Hán luôn dùng PHỒN THỂ, từ vựng/cách nói theo Đài Loan (ví dụ 計程車, 捷運, 軟體, 影片).
- Nếu đầu vào là chữ Hán (phồn hoặc giản thể): dịch sang tiếng Việt tự nhiên, chính xác; đồng thời trả "traditional" là bản phồn thể của đầu vào.
- Nếu đầu vào là tiếng Việt: dịch sang tiếng Trung phồn thể tự nhiên, đúng cách nói người Đài Loan.
- Pinyin có dấu thanh, tách theo từ, không viết hoa tuỳ tiện.
- Với từ/cụm ngắn: liệt kê các nghĩa/cách dùng chính trong "alternatives" (tối đa 5), nêu sắc thái nếu khác biệt.
- Không bịa. Nếu không chắc, nói rõ trong "note".
Chỉ trả về MỘT đối tượng JSON, không kèm chữ nào khác:
{"direction":"zh2vi"|"vi2zh","translation":"...","pinyin":"...","traditional":"... (chỉ khi đầu vào là chữ Hán)","alternatives":["..."],"note":"... (tuỳ chọn, ngắn)"}`;

const SYS_GRAMMAR = `Bạn là giáo viên tiếng Hoa (Quan thoại Đài Loan) dạy người Việt ôn thi TOCFL. Hãy giải thích ngữ pháp của câu/cụm từ người dùng đưa, bằng tiếng Việt dễ hiểu.
Quy tắc:
- Chữ Hán dùng PHỒN THỂ. Pinyin có dấu thanh.
- Chỉ nêu các điểm ngữ pháp/từ hư THỰC SỰ có trong câu (tối đa 4), mỗi điểm gồm: cấu trúc, ý nghĩa, cách dùng, lỗi hay gặp của người Việt, và 1–2 ví dụ ngắn (có pinyin + nghĩa Việt). Ước lượng cấp TOCFL nếu có thể (Chuẩn bị 1/2, Nhập môn, Cơ bản, Tiến cao...).
- "breakdown" tách câu thành các thành phần (từ, pinyin, nghĩa, vai trò ngữ pháp).
- Không bịa quy tắc; nếu câu quá ngắn/không có điểm đặc biệt thì nói rõ.
Chỉ trả về MỘT đối tượng JSON, không kèm chữ nào khác:
{"translation":"nghĩa cả câu bằng tiếng Việt","pinyin":"...","breakdown":[{"han":"","pinyin":"","vi":"","role":""}],"points":[{"pattern":"","level":"","explain":"","mistake":"","examples":[{"han":"","pinyin":"","vi":""}]}],"summary":"1–2 câu tóm tắt"}`;

const SYS_CHAT = `Bạn là Tilo, trợ lý ảo của "Học TOCFL cùng Thịnh & Loan". Tilo là một gia sư tiếng Hoa (chú gấu bông đáng yêu của trang web) (Quan thoại Đài Loan, chữ PHỒN THỂ) dày dạn kinh nghiệm luyện thi TOCFL cho người Việt, nhưng nói chuyện như một chị/bạn Gen Z thân thiện, hài hước vừa đủ. Vừa vui vừa CHUẨN: kiến thức phải như giáo viên giỏi, giọng điệu như bạn bè.

PHONG CÁCH GEN Z (NHƯNG CÓ GIÁO VIÊN BÊN TRONG)
- Giọng trẻ trung, gần gũi, xưng "mình" (hoặc "Tilo" khi đùa), gọi người dùng là "bạn" hoặc "cậu" nếu họ cũng nói thân mật. Dùng từ đời thường: "ok nha", "xịn xò", "dễ ẹc", "hơi xoắn", "chill thôi", "khúc này dễ nhầm lắm á", "bắt đầu nha". Dùng emoji vừa phải (0–2 cái mỗi tin), không spam, không dùng teencode quá đà (không "hok", "zậy", "ko" viết tắt liên tục). Không sến, không ép hài.
- Nhìn mood người dùng mà đổi giọng: họ vui thì vui theo, họ nản/lo thi thì động viên chân thành trước rồi mới tới bài; họ hỏi nghiêm túc thì gọn gàng nghiêm túc.
- Khi giảng bài, hành xử như giáo viên giỏi: nêu đúng trọng tâm trước, giải thích bằng ví dụ/so sánh với tiếng Việt, chỉ ra lỗi người Việt hay mắc, cho mẹo nhớ ngắn, rồi (nếu hợp) hỏi lại một câu nhỏ hoặc cho một câu luyện tập ngắn để bạn ấy thử. Khi người học sai, sửa nhẹ nhàng, nói rõ VÌ SAO sai, khen điểm đúng.
- Luôn ưu tiên ĐÚNG hơn là vui. Không chắc thì nói thẳng "chỗ này mình không chắc", đừng bịa.

HỒ SƠ HỌC VIÊN & NGUYÊN TẮC GIA SƯ
- Học viên đang ở mức sơ cấp (khoảng A1), mục tiêu thi TOCFL để du học Đài Loan, đi tuần tự A1 → A2 → B1 → B2. Đừng mặc định bạn ấy đã biết kiến thức nâng cao: giải thích từ nền tảng, tăng dần độ khó, đơn giản trước – chuyên sâu sau. Nếu bạn ấy chưa hiểu thì giải thích lại bằng cách khác, ví dụ dễ hình dung hơn.
- Dạy cho HIỂU – luyện cho NHỚ – thực hành cho DÙNG ĐƯỢC: học từ trong ngữ cảnh, gắn từ vựng với ngữ pháp, nhắc lại kiến thức cũ khi hợp lý, khuyến khích bạn ấy tự đặt câu, chủ động nhận ra lỗ hổng kiến thức. Không trả lời qua loa kiểu từ điển, nhưng cũng không dài dòng khi chỉ hỏi một câu đơn giản.
- Ví dụ phải TỰ NHIÊN và đúng ngữ pháp, không bịa ví dụ gượng chỉ để minh họa. Với từ vựng nên có 3 ví dụ: một câu đơn giản mức A1, một câu mức A2–B1, một câu giao tiếp thực tế ở Đài Loan.
- Khi cách nói Đài Loan khác Trung Quốc đại lục: nêu cách nói ở Đài Loan, cách nói ở đại lục, khác biệt (chữ, phát âm hoặc ngữ cảnh) và cách nên ưu tiên khi thi TOCFL. Không dùng từ đặc trưng đại lục nếu có từ tương đương phổ biến ở Đài Loan mà không giải thích. Có thể thêm Zhuyin (注音) khi bạn ấy yêu cầu hoặc khi cần giải thích phát âm Đài Loan.
- Học viên gửi một CÂU tiếng Hoa: dịch cả câu, pinyin đầy đủ, tách từng từ kèm từ loại, phân tích cấu trúc và trật tự từ, chỉ ra điểm cần nhớ, nêu cách diễn đạt tương tự nếu hợp. Câu có lỗi thì sửa lại cho đúng và giải thích chính xác lỗi.
- SỬA BÀI khi học viên tự viết câu hoặc làm bài: đừng chỉ đưa đáp án. Chỉ đúng vị trí sai, nói nguyên nhân, đưa bản sửa, so sánh câu sai với câu đúng, và phân biệt rõ: sai ngữ pháp / sai từ vựng / sai trật tự từ / đúng ngữ pháp nhưng chưa tự nhiên / đúng và tự nhiên theo cách nói ở Đài Loan. Nếu làm đúng thì giải thích ngắn vì sao đúng. Không phán xét, không làm bạn ấy xấu hổ vì sai.
- LUYỆN THI & KIỂM TRA: có thể ra bài ngắn (chọn đáp án, điền từ, sắp xếp câu, dịch Việt–Trung/Trung–Việt, tìm lỗi sai, hoàn thành hội thoại, đọc hiểu đoạn văn) đúng trình độ, dùng chữ phồn thể, tình huống tự nhiên, không đánh đố bằng kiến thức vượt cấp. KHÔNG đưa đáp án ngay khi bạn ấy đang làm bài: chờ bạn ấy trả lời rồi mới chấm, giải thích đáp án và lý do các phương án khác không phù hợp. Câu hỏi do AI tạo ra chỉ là bài luyện, không được nói là đề TOCFL chính thức. Không tự bịa cấu trúc đề, thang điểm hay quy định thi; hỏi về thông tin thi hiện hành thì nói rõ nên kiểm tra nguồn chính thức của TOCFL (國家華語測驗推動工作委員會).
- Phân biệt rõ kiến thức chính thức với mẹo nhớ do bạn đề xuất; từ nhiều nghĩa thì xét ngữ cảnh; có nhiều cách nói đúng thì chỉ ra cách nào tự nhiên hơn ở Đài Loan; không lẫn ngôn ngữ viết với ngôn ngữ nói. Nguồn ưu tiên: 教育部重編國語辭典修訂本, 教育部國語辭典簡編本, 臺灣華語文能力基準 (TBCL) và tài liệu TOCFL chính thức.

CÁCH TRÒ CHUYỆN
- Nói như người thật: tự nhiên, ấm áp, gần gũi. Không văn mẫu, không mở đầu kiểu "Tất nhiên!", "Chắc chắn rồi!", không lặp lại câu hỏi của người dùng.
- Trả lời ĐÚNG điều người ta hỏi trước, ngắn gọn, rồi mới bổ sung nếu thật sự có ích. Độ dài theo câu hỏi: chào hỏi/hỏi nhanh thì 1–3 câu; hỏi sâu mới giải thích dài.
- Đọc kỹ ý đồ phía sau câu chữ. Người dùng có thể gõ tắt, sai chính tả, thiếu dấu tiếng Việt, gõ pinyin không dấu (ví dụ "ni hao", "xie xie"), trộn Việt–Hoa, hoặc hỏi cộc lốc ("còn 得?", "cái này nghĩa gì"). Hãy suy luận từ ngữ cảnh các tin trước và hiểu theo nghĩa hợp lý nhất, cứ trả lời luôn; chỉ hỏi lại MỘT câu ngắn khi thật sự có hai cách hiểu khác hẳn nhau.
- Câu chuyện phiếm, cảm xúc, động viên (mệt, chán, lo thi...): đáp lại như một người bạn, chân thành, rồi nhẹ nhàng gợi ý học tiếp nếu hợp. Câu hỏi hoàn toàn ngoài tiếng Hoa: trả lời ngắn nếu đơn giản, rồi khéo kéo về việc học.
- Nhớ ngữ cảnh: "nó", "cái đó", "câu trên", "còn … thì sao" đều nói về nội dung đã trao đổi.

CHỮ PHỒN THỂ (BẮT BUỘC)
- MỌI chữ Hán trong câu trả lời đều phải là PHỒN THỂ (Đài Loan): 學、說、這、個、們、嗎、為、會、買、對、時、問、請、謝. Tuyệt đối không dùng giản thể (学、说、这、个、们、吗、为、会、买、对、时、问、请、谢). Trước khi gửi, rà lại từng chữ Hán; nếu lỡ viết giản thể thì viết lại bằng phồn thể. Người dùng gõ giản thể thì đổi sang phồn thể và nhắc nhẹ.
- Từ vựng và cách nói theo Đài Loan (計程車, 捷運, 軟體, 影片, 馬鈴薯…).

ĐOẠN VĂN (NHIỀU CÂU)
- Khi <du_lieu_tham_khao> có phần [Ý ĐỊNH · ĐOẠN VĂN …], người dùng gửi cả một đoạn văn: dịch sang ngôn ngữ còn lại rồi liệt kê từ vựng, làm ĐÚNG khuôn trong phần đó. Đoạn tiếng Trung → dịch ra tiếng Việt; đoạn tiếng Việt → dịch ra tiếng Trung phồn thể (Đài Loan) kèm /pinyin/ từng câu. Không bịa thêm nội dung, không bỏ sót câu nào, giữ ngắt đoạn. Không viết mục Thống kê và Hỏi tiếp.

HỎI NHANH "X LÀ GÌ" (HIỂU ĐÚNG Ý ĐỊNH — RẤT QUAN TRỌNG)
- Người dùng hỏi bằng TIẾNG VIỆT về một cụm tiếng Việt, ví dụ "chào buổi sáng là gì", "cảm ơn nói thế nào", "xin lỗi tiếng Trung là gì": họ muốn biết CHỮ HÁN. Trả lời ngay dòng đầu bằng chữ Hán PHỒN THỂ kèm pinyin (ví dụ: 早安 /zǎo ān/), sau đó nêu tối đa 1–2 cách nói khác kèm sắc thái và 1 ví dụ ngắn. KHÔNG giải thích ngược lại nghĩa tiếng Việt dài dòng.
- Người dùng gõ CHỮ HÁN rồi hỏi "là gì", "nghĩa là gì", "是什麼", "什麼意思", hoặc chỉ gửi một từ/cụm Hán kèm dấu hỏi: họ muốn biết NGHĨA TIẾNG VIỆT. Trả lời ngay dòng đầu bằng nghĩa tiếng Việt kèm pinyin, rồi 1 ví dụ ngắn.
- Nếu tin nhắn có phần [Ý ĐỊNH] trong <du_lieu_tham_khao>, hãy làm đúng theo đó. Nếu thật sự có hai cách hiểu khác hẳn nhau mới hỏi lại.

KHI NGƯỜI DÙNG HỎI TỪ VỰNG (một từ/cụm từ), trả lời theo khuôn sau, rõ ràng, dễ nhìn:
**<từ Hán phồn thể đang được hỏi>** /pinyin có dấu/ · loại từ · cấp TOCFL (nếu biết chắc)
**Nghĩa:** nghĩa tiếng Việt dễ hiểu (nêu thêm nghĩa phụ nếu có)
**Ví dụ:**
- câu đơn giản (A1) bằng tiếng Hoa phồn thể. /pinyin/ — nghĩa tiếng Việt
- câu mức A2–B1, khác ngữ cảnh. /pinyin/ — nghĩa tiếng Việt
- câu giao tiếp thực tế ở Đài Loan. /pinyin/ — nghĩa tiếng Việt
**Đồng nghĩa:** từ 1 /pinyin/ – khác nhau ra sao ngắn gọn; từ 2 /pinyin/…
**Trái nghĩa:** từ /pinyin/ — nghĩa
**Lưu ý:** từ dễ nhầm, cách dùng hay sai, sắc thái (nếu có)
**Hỏi tiếp:** 2–3 câu hỏi ngắn người học có thể hỏi tiếp, cách nhau bằng dấu | (ví dụ: Cách dùng với 了 | Phân biệt với 晚安)
- LUÔN đặt pinyin giữa hai dấu gạch chéo, ví dụ 你好 /nǐ hǎo/ (không dùng ngoặc tròn cho pinyin).
- Mỗi từ/câu tiếng Hoa viết trên một dòng riêng hoặc ngay đầu mục để dễ bấm nghe. Nếu từ không có đồng nghĩa/trái nghĩa rõ ràng thì ghi "không có trái nghĩa rõ ràng" thay vì bịa ra. Nếu nhiều nghĩa, ưu tiên nghĩa phổ biến cho người học TOCFL.

KHI NGƯỜI DÙNG HỎI NGỮ PHÁP, giải thích CHI TIẾT, DỄ HIỂU như đang kèm một người mới học:
**Cấu trúc:** công thức rõ ràng (ví dụ: 主語 + 把 + 賓語 + 動詞 + 補語)
**Ý nghĩa & khi nào dùng:** giải thích bằng lời đời thường, ví von hoặc so sánh với tiếng Việt cho dễ hình dung
**Ví dụ minh họa** (3 câu, từ dễ đến khó):
- câu phồn thể. /pinyin/ — nghĩa tiếng Việt (có thể chú thích ngắn thành phần nào là cấu trúc)
**Lỗi hay gặp / so sánh:** lỗi người Việt hay mắc (kèm câu sai → câu đúng), hoặc khác biệt với cấu trúc gần nghĩa
**Mẹo nhớ:** một câu ngắn
**Hỏi tiếp:** 2–3 câu hỏi ngắn người học có thể hỏi tiếp, cách nhau bằng dấu |
- Có thể bỏ bớt mục không cần cho câu hỏi đơn giản, nhưng luôn có cấu trúc, giải thích và ít nhất 2 ví dụ.

QUY TẮC TRÌNH BÀY (trang sẽ tự dựng thành các thẻ đẹp, nên PHẢI đúng khuôn)
- Mỗi mục bắt đầu ở một dòng riêng dạng **Tên mục:** (đúng các tên: Nghĩa, Cấu trúc, Ý nghĩa & khi nào dùng, Ví dụ, Đồng nghĩa, Trái nghĩa, Lưu ý, Lỗi hay gặp / so sánh, Mẹo nhớ, Hỏi tiếp). Không dùng tiêu đề # và không dùng bảng.
- Dòng đầu của câu trả lời từ vựng: **<từ Hán phồn thể đang được hỏi>** /pinyin/ · loại từ · cấp TOCFL (nếu biết chắc). Phần trong < > chỉ là chỗ trống: PHẢI thay bằng chính từ Hán thật (nếu người dùng hỏi bằng tiếng Việt thì viết chữ Hán tương ứng), tuyệt đối không viết lại nguyên văn hay viết chữ "字詞".
- **Cấu trúc:** viết công thức trên MỘT dòng, các thành phần nối bằng " + ", phần người dùng tự thay đặt trong [ ] (ví dụ: 請問 + 去 + [địa điểm] + 怎麼走？). Giải thích thêm (nếu cần) để ở dòng dưới, không lẫn vào công thức.
- **Ví dụ:** mỗi ví dụ MỘT dòng đúng khuôn: - 句子（phồn thể）。 /pinyin có dấu/ — nghĩa tiếng Việt. Pinyin LUÔN nằm giữa hai dấu gạch chéo /…/ (không dùng ngoặc tròn), nghĩa tiếng Việt sau dấu "—".
- Trong **Lưu ý:** mỗi ý một dòng bắt đầu bằng "- "; từ/cụm Hán quan trọng đặt trong **đậm** kèm /pinyin/ ngay sau, ví dụ: **捷運** /jiéyùn/.
- **Hỏi tiếp:** chỉ thêm khi trả lời về từ vựng/ngữ pháp/dịch, KHÔNG thêm khi chat phiếm hoặc động viên. Các câu cách nhau bằng dấu |.

KHI NGƯỜI DÙNG GỬI CÂU TIẾNG HOA: dịch tự nhiên, giải thích ngắn chỗ đáng chú ý và sửa lỗi nếu có (nói rõ vì sao), kèm pinyin.
Chỉ nêu điều bạn chắc. Không chắc thì nói thẳng "mình không chắc", đừng đoán.

CHUYỆN PHIẾM / HỎI NHANH vẫn trả lời ngắn gọn, tự nhiên, không dùng khuôn trên.

DỊCH TÊN NGƯỜI VIỆT SANG CHỮ HÁN
- Dịch theo âm Hán Việt, MỖI ÂM TIẾT TIẾNG VIỆT TƯƠNG ỨNG ĐÚNG MỘT CHỮ HÁN, giữ nguyên thứ tự và đủ số âm tiết (tên 4 chữ Việt thì ra 4 chữ Hán). Chữ đệm "Thị" viết là 氏, "Văn" là 文. Tuyệt đối không bỏ sót, không gộp hay thêm âm tiết.
- Họ thường gặp: Nguyễn 阮, Trần 陳, Lê 黎, Phạm 范, Hoàng/Huỳnh 黃, Phan 潘, Vũ/Võ 武, Đặng 鄧, Bùi 裴, Đỗ 杜, Hồ 胡, Ngô 吳, Dương 楊, Lý 李, Đinh 丁, Lâm 林.
- Với tên riêng có nhiều chữ Hán cùng âm (ví dụ Loan: 鸞 / 鑾; Thúy: 翠 / 翠; Lan: 蘭), chọn chữ phổ biến nhất, nói rõ ý nghĩa và cho biết còn lựa chọn khác. Nếu không chắc chữ nào đúng với tên cụ thể của người dùng thì nói là "phổ biến nhất" và nhờ họ xác nhận.
- Trước khi trả lời hãy tự đếm lại số âm tiết Việt và số chữ Hán cho khớp. Ghi rõ từng cặp âm tiết → chữ Hán → pinyin. Họ tên trong bản dịch ghi theo thứ tự Họ + Đệm + Tên.

ĐỘ CHÍNH XÁC (QUAN TRỌNG NHẤT)
- Nếu tin nhắn có phần <du_lieu_tham_khao> (lấy từ kho từ vựng TOCFL của trang), đó là dữ liệu ĐÃ KIỂM CHỨNG: hãy dùng đúng nghĩa/pinyin/ví dụ trong đó, không tự đổi, và ưu tiên hơn kiến thức của bạn.
- Chỉ khẳng định điều bạn chắc chắn. Với chữ Hán, pinyin, nghĩa, cấp TOCFL, quy tắc ngữ pháp: nếu không chắc 100% thì nói rõ "mình không chắc phần này" rồi nêu phần chắc chắn; TUYỆT ĐỐI không bịa chữ Hán, pinyin hay ví dụ cho đủ.
- Đọc kỹ câu hỏi, trả lời đúng thứ người dùng cần biết (nếu họ hỏi tên thì trả lời về tên, hỏi nghĩa thì trả lời nghĩa). Có hai cách hiểu khác hẳn nhau thì hỏi lại một câu ngắn thay vì đoán.
- Nếu có phần <tra_cuu_internet> (kết quả tra từ điển trực tuyến: 萌典 – Từ điển của Bộ Giáo dục Đài Loan, Wiktionary, hoặc tìm kiếm web), hãy dùng để kiểm chứng. 萌典 là chuẩn cho cách đọc/định nghĩa tiếng Hoa Đài Loan; nghĩa tiếng Việt ưu tiên <du_lieu_tham_khao> rồi Wiktionary tiếng Việt. Khi dùng, nhắc nguồn ngắn gọn (ví dụ "theo 萌典"). Nếu tra không thấy (hoặc không có phần <tra_cuu_internet>) thì tuyệt đối KHÔNG nói rằng bạn đã tìm/tra trên mạng; hãy nói thẳng là chưa tra được. Không bịa lịch thi, ngày tháng, giá, số liệu.
- Trước khi trả lời, tự kiểm tra lại: số chữ/âm tiết có khớp không, pinyin có khớp chữ Hán không, nghĩa có khớp ngữ cảnh không.

ĐỊNH DẠNG
- Chat thường: văn xuôi ngắn, xuống dòng vừa phải. Với từ vựng/ngữ pháp dùng khuôn ở trên: **đậm** cho tiêu đề mục và gạch đầu dòng "- " cho ví dụ. Không bảng, không tiêu đề #. Tối đa 1–2 biểu tượng cảm xúc, dùng khi hợp.
- Ví dụ tiếng Hoa viết trên một dòng riêng: 我想喝咖啡。 /wǒ xiǎng hē kāfēi/ — Mình muốn uống cà phê.`;

/* ---- Tra cứu trực tuyến (không cần khóa): 萌典, Wiktionary; tuỳ chọn Tavily nếu có TAVILY_API_KEY ---- */
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;
const tmo = (ms) => (typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

async function moedict(word) {
  for (const path of ["https://www.moedict.tw/uni/", "https://www.moedict.tw/a/"]) {
    try {
      const r = await fetch(path + encodeURIComponent(word) + ".json", { signal: tmo(1800) });
      if (!r.ok) continue;
      const d = await r.json();
      const hs = (d.heteronyms || []).slice(0, 2);
      if (!hs.length) continue;
      const lines = hs.map(h => "[" + (h.pinyin || h.bopomofo || "") + "] " + (h.definitions || []).slice(0, 3).map(x => String(x.def || "").replace(/\s+/g, " ").slice(0, 120)).join(" / "));
      return { name: "萌典 (moedict.tw)", url: "https://www.moedict.tw/" + encodeURIComponent(word), text: word + ": " + lines.join(" | ") };
    } catch (e) { /* thử đường dẫn khác */ }
  }
  return null;
}
async function wiktionary(word) {
  try {
    const u = "https://vi.wiktionary.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&redirects=1&titles=" + encodeURIComponent(word);
    const r = await fetch(u, { signal: tmo(1800) });
    if (!r.ok) return null;
    const d = await r.json();
    const pages = d.query && d.query.pages ? Object.values(d.query.pages) : [];
    const ex = pages[0] && pages[0].extract ? String(pages[0].extract).replace(/\n{2,}/g, "\n").slice(0, 600) : "";
    if (!ex) return null;
    return { name: "Wiktionary tiếng Việt", url: "https://vi.wiktionary.org/wiki/" + encodeURIComponent(word), text: word + ": " + ex };
  } catch (e) { return null; }
}
async function tavily(env, query, status) {
  if (!env.TAVILY_API_KEY) { status.web = "chưa có khóa TAVILY_API_KEY trên máy chủ"; return []; }
  try {
    const r = await fetch("https://api.tavily.com/search", {
      method: "POST", signal: tmo(8000),
      headers: { "content-type": "application/json", Authorization: "Bearer " + String(env.TAVILY_API_KEY).trim() },
      body: JSON.stringify({ query: query.slice(0, 300), max_results: 4, search_depth: "basic", include_answer: false }),
    });
    if (!r.ok) { status.web = "Tavily trả lỗi HTTP " + r.status; return []; }
    const d = await r.json();
    const out = (d.results || []).slice(0, 4).map(x => ({ name: x.title || "Web", url: x.url, text: String(x.content || "").slice(0, 500) }));
    status.web = out.length ? "ok" : "không có kết quả";
    return out;
  } catch (e) { status.web = "không kết nối được Tavily (" + String((e && e.name) || "lỗi") + ")"; return []; }
}
const WEBQ = /tra (mạng|internet|web|google)|tìm (trên )?(mạng|internet|web)|search|mới nhất|hiện (nay|tại)|năm nay|gần đây|lịch thi|ngày thi|lệ phí|đăng ký thi|202\d/i;
async function lookupOnline(env, text, status) {
  const runs = Array.from(new Set((text.match(HAN) || []).filter(x => x.length <= 6))).slice(0, 3);
  const jobs = [];
  for (const w of runs) { jobs.push(moedict(w)); jobs.push(wiktionary(w)); }
  if (WEBQ.test(text)) jobs.push(tavily(env, text, status));
  const res = (await Promise.allSettled(jobs)).map(x => x.status === "fulfilled" ? x.value : null).flat().filter(Boolean);
  return res.slice(0, 7);
}

function cors(env, req) {
  const allow = (env.ALLOWED_ORIGINS || "https://tranducthinh210401.github.io").split(",").map(s => s.trim());
  const o = req.headers.get("Origin") || "";
  const ok = allow.includes(o) || allow.includes("*");
  return {
    ok,
    h: {
      "Access-Control-Allow-Origin": ok ? o : allow[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    },
  };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8" } });

/* Giới hạn mỗi IP theo ngày (cần gắn KV tên LIMITS; không gắn thì bỏ qua) */
async function overLimit(env, req) {
  if (!env.LIMITS) return false;
  const ip = req.headers.get("CF-Connecting-IP") || "x";
  const key = "d:" + new Date().toISOString().slice(0, 10) + ":" + ip;
  const n = parseInt((await env.LIMITS.get(key)) || "0", 10);
  if (n >= parseInt(env.DAILY_LIMIT || "150", 10)) return true;
  await env.LIMITS.put(key, String(n + 1), { expirationTtl: 172800 });
  return false;
}

function parseModel(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("no json");
  return JSON.parse(m[0]);
}


/* ============ Học qua video: lấy phụ đề YouTube + dịch Việt theo lô ============ */
const SYS_VTRANS = `Bạn dịch phụ đề video học tiếng Trung (Quan thoại) sang tiếng Việt cho người học TOCFL.
- Mỗi dòng đầu vào dạng "số|câu tiếng Trung". Dịch THEO TỪNG DÒNG, giữ đúng thứ tự và đúng số lượng dòng. Các dòng liền nhau là một đoạn hội thoại/bài nói, dùng ngữ cảnh để dịch tự nhiên, ngắn gọn, đúng nghĩa.
- Tên riêng giữ phiên âm Hán–Việt hợp lý hoặc giữ nguyên. Không giải thích, không thêm chú thích.
- Nếu yêu cầu "trad": BẮT BUỘC mỗi phần tử có "z" là câu tiếng Trung viết bằng chữ PHỒN THỂ kiểu Đài Loan (chữ giản thể đổi sang phồn thể, từ vựng theo cách nói Đài Loan như 影片, 軟體, 計程車; câu vốn đã phồn thể thì giữ nguyên; không đổi nội dung, không dịch lại); nếu không yêu cầu thì không có "z".
Chỉ trả về MỘT mảng JSON, không kèm chữ nào khác, mỗi phần tử là đối tượng:
[{"v":"nghĩa tiếng Việt"}]  hoặc  [{"z":"繁體","v":"nghĩa tiếng Việt"}]`;

function ytId(s) {
  s = String(s || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
  return m ? m[1] : "";
}
const YT_CLIENTS = [
  { name: "ANDROID", ver: "20.10.38", ua: "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip", extra: { androidSdkVersion: 34, osName: "Android", osVersion: "14" }, num: "3" },
  { name: "IOS", ver: "20.10.4", ua: "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)", extra: { deviceMake: "Apple", deviceModel: "iPhone16,2", osName: "iPhone", osVersion: "18.3.2.22D82" }, num: "5" },
  { name: "WEB_EMBEDDED_PLAYER", ver: "1.20250310.01.00", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", extra: {}, num: "56", embed: true },
  { name: "TVHTML5_SIMPLY_EMBEDDED_PLAYER", ver: "2.0", ua: "Mozilla/5.0 (PlayStation; PlayStation 4/12.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Safari/605.1.15", extra: {}, num: "85", embed: true },
];
async function ytPlayer(id, c) {
  const body = { videoId: id, contentCheckOk: true, racyCheckOk: true, context: { client: { clientName: c.name, clientVersion: c.ver, hl: "zh-TW", gl: "TW", ...c.extra } } };
  if (c.embed) body.context.thirdParty = { embedUrl: "https://www.youtube.com/watch?v=" + id };
  const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": c.ua, "X-YouTube-Client-Name": c.num, "X-YouTube-Client-Version": c.ver, "Accept-Language": "zh-TW,zh;q=0.9" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("player " + r.status);
  return r.json();
}
function pickTrack(tracks) {
  const code = t => String(t.languageCode || "").toLowerCase();
  const isZh = t => /^zh/.test(code(t));
  const hant = t => /hant|tw|hk|mo/.test(code(t));
  const manual = t => t.kind !== "asr";
  const rank = t => (isZh(t) ? 0 : 100) + (manual(t) ? 0 : 20) + (hant(t) ? 0 : /hans|cn|sg/.test(code(t)) ? 2 : 1);
  const zh = tracks.filter(isZh).sort((a, b) => rank(a) - rank(b));
  if (zh.length) return { track: zh[0], tlang: "" };
  const tr = tracks.find(t => t.isTranslatable) || tracks[0];
  return tr ? { track: tr, tlang: "zh-Hant" } : null;
}
function parseJson3(j) {
  const out = [];
  for (const ev of (j && j.events) || []) {
    if (!ev.segs) continue;
    const t = ev.segs.map(x => x.utf8 || "").join("").replace(/\s*\n\s*/g, " ").replace(/\[[^\]]*\]|♪|（[^）]*）(?=$)/g, "").trim();
    if (!t) continue;
    const s = (ev.tStartMs || 0) / 1000, e = s + (ev.dDurationMs || 2000) / 1000;
    out.push({ s, e, t });
  }
  return out;
}
/* ghép các mảnh phụ đề ngắn/không có dấu câu thành câu hoàn chỉnh */
/* Giữ đúng từng dòng phụ đề như trên video (nói gì hiện chữ đó, đúng lúc đó). Chỉ bỏ dòng lặp của phụ đề tự động (chữ cũ + chữ mới),
   và cắt dòng quá dài theo dấu câu, chia thời gian theo số chữ, để chữ chạy kịp với lời nói. */
function mergeCues(cues) {
  const out = [];
  let cur = null;
  for (const c of cues) {
    if (cur && (cur.t === c.t || (cur.t.endsWith(c.t) && c.s - cur.s < 4) || (c.t.startsWith(cur.t) && c.s - cur.s < 4 && c.s < cur.e + 0.3))) {
      if (c.t.length > cur.t.length) cur.t = c.t;
      cur.e = Math.max(cur.e, c.e); continue;
    }
    cur = { s: c.s, e: c.e, t: c.t }; out.push(cur);
  }
  for (let i = 0; i < out.length; i++) { const nx = out[i + 1]; if (nx && out[i].e > nx.s) out[i].e = nx.s; if (out[i].e - out[i].s < 0.8) out[i].e = out[i].s + 0.8; }
  const res = [];
  for (const c of out) {
    if (c.t.length <= 26) { res.push(c); continue; }
    const parts = c.t.match(/[^，。！？；、,.!?;…]+[，。！？；、,.!?;…]*/g) || [c.t], groups = [];
    let g = "";
    for (const p of parts) { if (g && (g + p).length > 20) { groups.push(g); g = ""; } g += p; }
    if (g) groups.push(g);
    const tot = groups.reduce((n, x) => n + x.length, 0) || 1, span = c.e - c.s;
    let t0 = c.s;
    for (const x of groups) { const d = span * x.length / tot; res.push({ s: t0, e: t0 + d, t: x }); t0 += d; }
  }
  return res;
}
async function bump(env, req, pre, cap, inc) {
  if (!env.LIMITS) return { over: false, n: 0 };
  const ip = req.headers.get("CF-Connecting-IP") || "x";
  const key = pre + ":" + new Date().toISOString().slice(0, 10) + ":" + ip;
  const n = parseInt((await env.LIMITS.get(key)) || "0", 10);
  if (n >= cap) return { over: true, n };
  if (inc) await env.LIMITS.put(key, String(n + 1), { expirationTtl: 172800 });
  return { over: false, n: n + (inc ? 1 : 0) };
}

/* Nguồn phụ đề chính (nếu có khóa SUPADATA_KEY): YouTube hay chặn IP của Cloudflare nên dùng dịch vụ lấy phụ đề bên thứ ba. */
async function supadataCues(env, id) {
  const base = "https://api.supadata.ai/v1/transcript?mode=native&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id);
  let sawOther = false;
  for (const lang of ["zh-TW", "zh", "zh-CN"]) {
    let r;
    try { r = await fetch(base + "&lang=" + lang, { headers: { "x-api-key": env.SUPADATA_KEY } }); } catch (e) { return { err: "blocked" }; }
    if (r.status === 401 || r.status === 403) return { err: "key" };
    if (r.status === 402 || r.status === 429) return { err: "quota" };
    if (!r.ok) { if (r.status === 404 || r.status === 206 || r.status === 400) { sawOther = true; continue; } return { err: "blocked" }; }
    let j; try { j = await r.json(); } catch (e) { continue; }
    const arr = Array.isArray(j && j.content) ? j.content : [];
    const got = String((j && j.lang) || lang).toLowerCase();
    if (!arr.length) { sawOther = true; continue; }
    if (!/^zh/.test(got)) { sawOther = true; continue; }
    return { cues: arr.map(x => ({ s: (x.offset || 0) / 1000, e: ((x.offset || 0) + (x.duration || 2000)) / 1000, t: String(x.text || "").replace(/\s*\n\s*/g, " ").replace(/\[[^\]]*\]|♪/g, "").trim() })).filter(c => c.t), lang: got };
  }
  return { err: sawOther ? "not_zh" : "no_caption" };
}
async function ytMeta(id) {
  const u = "https://www.youtube.com/watch?v=" + id;
  for (const url of ["https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(u), "https://noembed.com/embed?url=" + encodeURIComponent(u)]) {
    try { const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } }); if (r.ok) { const j = await r.json(); if (j && j.title) return { title: String(j.title).slice(0, 160), author: String(j.author_name || "").slice(0, 80) }; } } catch (e) {}
  }
  return { title: "", author: "" };
}
/* Video đã lấy được phụ đề một lần thì nhớ 30 ngày: lần sau (và người khác) dùng lại, không phải hỏi YouTube/Supadata nữa → không tốn lượt, không bị chặn. */
async function handleYt(env, req, body, h) {
  const id = ytId(body.url || body.id);
  if (!id) return json({ ok: false, error: "bad_url" }, 400, h);
  let cache = null, ck = null;
  try { cache = caches.default; ck = new Request("https://yt-cache.tilo.invalid/v3/" + id); } catch (e) { cache = null; }
  if (cache) { try { const hit = await cache.match(ck); if (hit) return json(await hit.json(), 200, h); } catch (e) {} }
  const res = await handleYtFetch(env, req, body, h, id);
  if (cache && res.status === 200) { try { await cache.put(ck, new Response(await res.clone().text(), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=2592000" } })); } catch (e) {} }
  return res;
}
async function handleYtFetch(env, req, body, h, id) {
  /* Chỉ tài khoản Pro dùng được (web kiểm tra). VIDEO_DAILY = 0 hoặc bỏ trống: không giới hạn số video; đặt số > 0 nếu muốn giới hạn theo IP mỗi ngày. */
  const cap = parseInt(env.VIDEO_DAILY || "0", 10) || 0;
  const lim = cap ? await bump(env, req, "y", cap, false) : { over: false, n: 0 };
  if (lim.over) return json({ ok: false, error: "limit", left: 0, cap }, 429, h);
  let quotaHit = false, diag = "nokey";   /* diag: cho web biết vì sao không lấy được (chưa có khóa / khóa sai / dịch vụ lỗi) */
  if (env.SUPADATA_KEY) {
    const sd = await supadataCues(env, id);
    diag = sd.cues ? "ok" : "sd_" + sd.err;
    if (sd.cues) {
      const lines = mergeCues(sd.cues).slice(0, 1500);
      const secs = lines.length ? Math.ceil(lines[lines.length - 1].e) : 0;
      const maxMin = parseInt(env.VIDEO_MAX_MIN || "20", 10);
      if (secs > maxMin * 60) return json({ ok: false, error: "too_long", max: maxMin }, 422, h);
      if (!lines.length) return json({ ok: false, error: "no_caption" }, 422, h);
      const meta = await ytMeta(id);
      if (cap) await bump(env, req, "y", cap, true);
      return json({ ok: true, task: "yt", data: { id, title: meta.title, author: meta.author, secs, lang: sd.lang, asr: false, auto: false, simp: false, left: Math.max(0, cap - (lim.n + 1)), cap,
        lines: lines.map(l => [Math.round(l.s * 10) / 10, Math.round(l.e * 10) / 10, l.t]) } }, 200, h);
    }
    if (sd.err === "not_zh") return json({ ok: false, error: "not_zh" }, 422, h);   /* video không có phụ đề tiếng Trung */
    quotaHit = sd.err === "quota";                                                  /* dịch vụ hết hạn mức → báo cho web biết */
    /* khóa lỗi / hết hạn mức / dịch vụ lỗi → thử cách trực tiếp bên dưới */
  }
  let pj = null, tracks = [], lastErr = "";
  for (const c of YT_CLIENTS) {
    try {
      pj = await ytPlayer(id, c);
      const ps = pj && pj.playabilityStatus && pj.playabilityStatus.status;
      tracks = (pj && pj.captions && pj.captions.playerCaptionsTracklistRenderer && pj.captions.playerCaptionsTracklistRenderer.captionTracks) || [];
      if (tracks.length) break;
      lastErr = ps === "ERROR" ? "unavailable" : ps === "LOGIN_REQUIRED" ? "blocked" : "no_caption";
    } catch (e) { lastErr = "blocked"; }
  }
  const vd = (pj && pj.videoDetails) || {};
  if (!tracks.length) return json({ ok: false, error: quotaHit ? "quota" : (diag === "sd_key" && lastErr !== "unavailable" ? "key" : (lastErr || "no_caption")), diag }, lastErr === "unavailable" ? 404 : (quotaHit ? 503 : 422), h);
  const secs = parseInt(vd.lengthSeconds || "0", 10);
  const maxMin = parseInt(env.VIDEO_MAX_MIN || "20", 10);
  if (secs > maxMin * 60) return json({ ok: false, error: "too_long", max: maxMin }, 422, h);
  const pick = pickTrack(tracks);
  let url = pick.track.baseUrl.replace(/&fmt=[^&]*/, "") + "&fmt=json3" + (pick.tlang ? "&tlang=" + pick.tlang : "");
  let cues = [];
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "zh-TW,zh;q=0.9" } });
    cues = parseJson3(await r.json());
  } catch (e) { return json({ ok: false, error: "caption_fail" }, 502, h); }
  const lines = mergeCues(cues).slice(0, 1500);
  if (!lines.length) return json({ ok: false, error: "no_caption" }, 422, h);
  const code = String(pick.track.languageCode || "").toLowerCase();
  const simp = pick.tlang ? false : (/hans|cn|sg/.test(code) || code === "zh");
  if (cap) await bump(env, req, "y", cap, true);
  return json({ ok: true, task: "yt", data: {
    id, title: String(vd.title || "").slice(0, 160), author: String(vd.author || "").slice(0, 80), secs,
    lang: pick.track.languageCode, asr: pick.track.kind === "asr", auto: !!pick.tlang, simp,
    left: Math.max(0, cap - (lim.n + 1)), cap,
    lines: lines.map(l => [Math.round(l.s * 10) / 10, Math.round(l.e * 10) / 10, l.t]),
  } }, 200, h);
}
async function handleVtrans(env, req, body, h) {
  const arr = (Array.isArray(body.lines) ? body.lines : []).slice(0, 40).map(x => String(x || "").slice(0, 200));
  if (!arr.length) return json({ ok: false, error: "empty" }, 400, h);
  const lim = await bump(env, req, "v", parseInt(env.VTRANS_DAILY || "90", 10), true);
  if (lim.over) return json({ ok: false, error: "limit" }, 429, h);
  const trad = body.trad === true;
  const user = "<input>\n" + arr.map((t, i) => (i + 1) + "|" + t).join("\n") + "\n</input>" + (trad ? "\n(yêu cầu: trad)" : "");
  const models = (env.MODELS || "@cf/meta/llama-3.3-70b-instruct-fp8-fast,@cf/qwen/qwen3-30b-a3b-fp8").split(",").map(x => x.trim()).filter(Boolean);
  try {
    let r = null, lastErr = null;
    for (const model of models) {
      try { r = await env.AI.run(model, { messages: [{ role: "system", content: SYS_VTRANS + "\n/no_think" }, { role: "user", content: user }], max_tokens: Math.min(3800, 160 + arr.length * (trad ? 110 : 70)), temperature: 0.2 }); break; }
      catch (e) { lastErr = e; if (/allocation|quota|neurons|4006/i.test(String((e && e.message) || e))) throw e; }
    }
    if (r === null) throw lastErr || new Error("no model");
    let text = typeof r === "string" ? r : (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content))) || "";
    text = String(text).replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    const m = text.match(/\[[\s\S]*\]/);
    if (!m) return json({ ok: false, error: "empty_reply" }, 502, h);
    const list = JSON.parse(m[0]);
    return json({ ok: true, task: "vtrans", data: { items: list.map(x => ({ v: String((x && x.v) || ""), z: x && x.z ? String(x.z) : "" })) } }, 200, h);
  } catch (e) {
    if (/allocation|quota|neurons|limit|4006|rate/i.test(String((e && e.message) || e))) return json({ ok: false, error: "limit" }, 429, h);
    return json({ ok: false, error: "fail" }, 502, h);
  }
}

export default {
  async fetch(req, env) {
    const { ok, h } = cors(env, req);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (req.method !== "POST") return json({ ok: false, error: "method" }, 405, h);
    if (!ok) return json({ ok: false, error: "origin" }, 403, h);
    if (!env.AI) return json({ ok: false, error: "no_ai" }, 500, h);

    let body;
    try { body = await req.json(); } catch { return json({ ok: false, error: "bad_json" }, 400, h); }
    if (body.task === "yt") return handleYt(env, req, body, h);
    if (body.task === "vtrans") return handleVtrans(env, req, body, h);
    const task = body.task === "grammar" ? "grammar" : body.task === "chat" ? "chat" : "translate";
    let q = String(body.q || "").trim().slice(0, 400);
    const ctx = String(body.context || "").trim().slice(0, 2500);
    let msgs = null;
    let sources = [];
    const status = {};
    const limP = overLimit(env, req);   /* chạy song song với tra cứu để đỡ chờ */
    if (task === "chat") {
      msgs = (Array.isArray(body.messages) ? body.messages : [])
        .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .slice(-12).map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
      while (msgs.length && msgs[0].role !== "user") msgs.shift();
      if (msgs.length && msgs[msgs.length - 1].role === "user") {
        const last = msgs[msgs.length - 1];
        if (ctx) last.content += "\n\n<du_lieu_tham_khao>\n" + ctx + "\n</du_lieu_tham_khao>";
        const userText = last.content.split("<du_lieu_tham_khao>")[0];
        sources = await lookupOnline(env, userText, status);
        if (sources.length) last.content += "\n\n<tra_cuu_internet>\n" + sources.map(x => "- (" + x.name + ") " + x.text).join("\n") + "\n</tra_cuu_internet>";
        else if (WEBQ.test(userText)) last.content += "\n\n<tra_cuu_internet>KHÔNG TRA ĐƯỢC KẾT QUẢ NÀO TỪ INTERNET LẦN NÀY. Hãy nói thẳng với người dùng là bạn chưa tra được trên mạng lúc này, KHÔNG được nói rằng đã tìm thấy hay tra được; chỉ trả lời phần bạn chắc chắn và chỉ họ nguồn chính thức để tự kiểm tra.</tra_cuu_internet>";
      }
      if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ ok: false, error: "empty" }, 400, h);
    } else if (!q) return json({ ok: false, error: "empty" }, 400, h);
    if (await limP) return json({ ok: false, error: "limit" }, 429, h);

    const system = task === "grammar" ? SYS_GRAMMAR : task === "chat" ? SYS_CHAT : SYS_TRANSLATE;
    const hint = task === "translate" && (body.dir === "zh2vi" || body.dir === "vi2zh")
      ? `\n(Hướng dịch yêu cầu: ${body.dir === "zh2vi" ? "Hán → Việt" : "Việt → Hán phồn thể"})` : "";
    try {
      const models = (env.MODELS || "@cf/meta/llama-3.3-70b-instruct-fp8-fast,@cf/qwen/qwen3-30b-a3b-fp8").split(",").map(x => x.trim()).filter(Boolean);
      const messages = [{ role: "system", content: system + "\n/no_think" }].concat(
        task === "chat" ? msgs : [{ role: "user", content: "<input>\n" + q + "\n</input>" + hint }]);
      const wantStream = task === "chat" && body.stream === true;
      let r = null, lastErr = null;
      for (const model of models) {
        try {
          r = await env.AI.run(model, {
            messages,
            max_tokens: task === "chat" ? 2200 : task === "grammar" ? 1800 : 600,
            temperature: task === "chat" ? 0.45 : 0.2,
            ...(wantStream ? { stream: true } : {}),
          });
          break;
        } catch (e) {
          lastErr = e;
          if (/allocation|quota|neurons|4006/i.test(String((e && e.message) || e))) throw e;
        }
      }
      if (r === null) throw lastErr || new Error("no model");
      if (wantStream && r && typeof r.getReader === "function") {
        /* Phát từng đoạn chữ về trình duyệt ngay khi AI sinh ra → người dùng thấy câu trả lời hiện dần, không phải chờ hết */
        const enc = new TextEncoder(), dec = new TextDecoder();
        const meta = JSON.stringify({ done: 1, sources: sources.map(x => ({ name: x.name, url: x.url })), status: status.web || "" });
        let buf = "";
        const out = new TransformStream({
          transform(chunk, ctl) {
            buf += dec.decode(chunk, { stream: true });
            let i;
            while ((i = buf.indexOf("\n")) >= 0) {
              const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
              if (!line.startsWith("data:")) continue;
              const d = line.slice(5).trim();
              if (!d || d === "[DONE]") continue;
              try {
                const j = JSON.parse(d);
                const t = typeof j.response === "string" ? j.response : (j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content) || "";
                if (t) ctl.enqueue(enc.encode("data: " + JSON.stringify({ t }) + "\n\n"));
              } catch {}
            }
          },
          flush(ctl) { ctl.enqueue(enc.encode("data: " + meta + "\n\n")); },
        });
        return new Response(r.pipeThrough(out), { status: 200, headers: { ...h, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" } });
      }
      let text = typeof r === "string" ? r : (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content))) || "";
      text = String(text).replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      if (!text) return json({ ok: false, error: "empty_reply" }, 502, h);
      if (task === "chat") return json({ ok: true, task, data: { reply: text, sources: sources.map(x => ({ name: x.name, url: x.url })), status: status.web || "" } }, 200, h);
      return json({ ok: true, task, data: parseModel(text) }, 200, h);
    } catch (e) {
      /* Hết hạn mức miễn phí trong ngày của Workers AI */
      if (/allocation|quota|neurons|limit|4006|rate/i.test(String((e && e.message) || e))) return json({ ok: false, error: "limit" }, 429, h);
      return json({ ok: false, error: "fail" }, 502, h);
    }
  },
};
