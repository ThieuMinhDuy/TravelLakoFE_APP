/**
 * Dữ liệu bài viết "Cẩm nang & Kinh nghiệm".
 * Backend chưa có API bài viết nên nội dung được viết sẵn trong app.
 * Khi backend có API (vd: GET /articles) chỉ cần thay chỗ lấy dữ liệu.
 */

export interface ArticleSection {
  /** Tiêu đề mục (in đậm) */
  heading: string;
  /** Các đoạn văn của mục */
  paragraphs: string[];
  /** Danh sách gạch đầu dòng (nếu có) */
  bullets?: string[];
}

export interface TravelArticle {
  id: string;
  /** Chuyên mục (hiện dạng chữ in hoa phía trên tiêu đề) */
  category: string;
  title: string;
  /** Đoạn mở đầu (sapo) */
  summary: string;
  image: string;
  imageCaption: string;
  sections: ArticleSection[];
  /** Hộp "Lời khuyên" cuối bài */
  tip: string;
}

export const TRAVEL_ARTICLES: TravelArticle[] = [
  {
    id: 'tip-1',
    category: 'Chuẩn bị',
    title: '5 mẹo chuẩn bị hành lý gọn nhẹ cho chuyến đi dài ngày',
    summary:
      'Một chiếc vali gọn gàng giúp bạn di chuyển nhẹ nhàng hơn, tránh phí hành lý quá cước và tiết kiệm thời gian ở sân bay. Dưới đây là 5 mẹo đơn giản mà bạn có thể áp dụng ngay cho chuyến đi sắp tới.',
    image:
      'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?auto=format&fit=crop&w=1200&q=80',
    imageCaption: 'Chuẩn bị hành lý gọn nhẹ giúp hành trình thoải mái hơn. Ảnh: Unsplash',
    sections: [
      {
        heading: '1. Lên danh sách đồ cần mang',
        paragraphs: [
          'Viết ra những thứ thật sự cần dùng dựa trên số ngày đi, thời tiết nơi đến và các hoạt động dự định. Danh sách giúp bạn không quên đồ quan trọng và cũng không mang theo những thứ “để phòng” mà cuối cùng không dùng tới.',
        ],
      },
      {
        heading: '2. Cuộn tròn quần áo thay vì gấp phẳng',
        paragraphs: [
          'Quần áo được cuộn tròn thường chiếm ít chỗ hơn và ít bị nhăn hơn so với gấp phẳng. Bạn có thể dùng thêm túi chia ngăn để phân loại áo, quần, đồ lót, giúp tìm đồ nhanh mà không phải lục tung cả vali.',
        ],
      },
      {
        heading: '3. Chọn trang phục dễ phối',
        paragraphs: [
          'Ưu tiên quần áo có màu trung tính, dễ phối với nhau để một vài món có thể tạo ra nhiều bộ khác nhau. Những món cồng kềnh nhất như áo khoác hay giày thể thao nên mặc luôn trên người khi di chuyển.',
        ],
      },
      {
        heading: '4. Để đồ vệ sinh cá nhân vào túi zip trong suốt',
        paragraphs: [
          'Nhiều hãng bay giới hạn chất lỏng trong hành lý xách tay, mỗi chai thường không quá 100ml và cần để trong túi trong suốt. Hãy kiểm tra quy định của hãng bay trước khi đi và chiết mỹ phẩm sang lọ nhỏ để gọn hơn.',
        ],
      },
      {
        heading: '5. Giữ đồ quan trọng trong hành lý xách tay',
        paragraphs: [
          'Những món không thể thiếu nên luôn ở bên người, phòng trường hợp hành lý ký gửi bị thất lạc hoặc đến chậm:',
        ],
        bullets: [
          'Giấy tờ tùy thân, vé và bản chụp giấy tờ',
          'Thuốc cá nhân và một bộ quần áo dự phòng',
          'Sạc dự phòng (pin dự phòng thường không được phép để trong hành lý ký gửi)',
          'Điện thoại, ví và các thiết bị điện tử có giá trị',
        ],
      },
    ],
    tip:
      'Cân thử vali ở nhà trước khi ra sân bay và so sánh với mức hành lý miễn cước trên vé để tránh phải trả thêm phí.',
  },
  {
    id: 'tip-2',
    category: 'Mùa du lịch',
    title: 'Thời điểm lý tưởng để khám phá các vịnh và đảo Việt Nam',
    summary:
      'Việt Nam có đường bờ biển dài với khí hậu khác nhau giữa ba miền, vì vậy mùa đẹp nhất của mỗi vùng biển đảo cũng không giống nhau. Chọn đúng thời điểm sẽ giúp bạn có biển êm, trời trong và chuyến đi trọn vẹn hơn.',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    imageCaption: 'Biển êm và trời trong là điều kiện lý tưởng cho chuyến du lịch biển đảo. Ảnh: Unsplash',
    sections: [
      {
        heading: 'Miền Bắc: Vịnh Hạ Long, Cô Tô',
        paragraphs: [
          'Khoảng tháng 3 đến tháng 5 và tháng 9 đến tháng 11 thường có thời tiết dễ chịu, ít mưa bão. Mùa hè nắng nóng và hay có bão, một số chuyến tàu tham quan vịnh có thể bị tạm dừng khi thời tiết xấu.',
        ],
      },
      {
        heading: 'Miền Trung: Lý Sơn, Nha Trang, Cù Lao Chàm',
        paragraphs: [
          'Biển miền Trung thường đẹp nhất vào khoảng tháng 3 đến tháng 8, khi nắng nhiều và sóng êm. Từ khoảng tháng 9 đến tháng 12 là mùa mưa bão, tàu ra đảo có thể bị hạn chế.',
        ],
      },
      {
        heading: 'Miền Nam: Phú Quốc, Côn Đảo',
        paragraphs: [
          'Phú Quốc thường đẹp nhất trong mùa khô, khoảng tháng 11 đến tháng 4 năm sau, biển trong và ít mưa. Côn Đảo có biển khá êm vào khoảng tháng 3 đến tháng 6, phù hợp để tắm biển và lặn ngắm san hô.',
        ],
      },
      {
        heading: 'Trước khi đặt chuyến đi',
        paragraphs: ['Thời tiết mỗi năm có thể thay đổi, vì vậy bạn nên:'],
        bullets: [
          'Xem dự báo thời tiết và tin bão vài ngày trước khi đi',
          'Hỏi trước lịch tàu ra đảo vì tàu có thể dừng chạy khi biển động',
          'Tránh các dịp lễ lớn nếu muốn đi vắng người và giá phòng dễ chịu hơn',
        ],
      },
    ],
    tip:
      'Thời gian trong bài chỉ mang tính tham khảo. Hãy luôn kiểm tra dự báo thời tiết và thông báo của cơ quan địa phương trước khi ra đảo.',
  },
  {
    id: 'tip-3',
    category: 'Bí quyết',
    title: 'Checklist an toàn và mẹo tiết kiệm khi du lịch tự túc',
    summary:
      'Du lịch tự túc cho bạn sự chủ động, nhưng cũng đòi hỏi chuẩn bị kỹ hơn. Một checklist đơn giản về an toàn và chi phí sẽ giúp chuyến đi suôn sẻ và tránh những bất ngờ không mong muốn.',
    image:
      'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80',
    imageCaption: 'Chuẩn bị kỹ giúp chuyến đi tự túc an toàn và tiết kiệm hơn. Ảnh: Unsplash',
    sections: [
      {
        heading: 'An toàn trước khi đi',
        paragraphs: ['Dành chút thời gian chuẩn bị những việc sau:'],
        bullets: [
          'Chụp lại giấy tờ tùy thân, vé và lưu ở nơi dễ lấy',
          'Gửi lịch trình cho người thân và hẹn giờ liên lạc',
          'Tải bản đồ ngoại tuyến cho khu vực sẽ đến, phòng khi sóng điện thoại yếu',
          'Cân nhắc mua bảo hiểm du lịch nếu đi xa hoặc tham gia hoạt động mạo hiểm',
        ],
      },
      {
        heading: 'Số điện thoại khẩn cấp tại Việt Nam',
        paragraphs: ['Hãy lưu sẵn các số khẩn cấp:'],
        bullets: ['113: Công an', '114: Cứu hỏa, cứu nạn cứu hộ', '115: Cấp cứu y tế'],
      },
      {
        heading: 'Mẹo tiết kiệm chi phí',
        paragraphs: [
          'Đặt vé máy bay và phòng nghỉ sớm thường có nhiều lựa chọn giá tốt hơn, nhất là vào mùa cao điểm. Lập ngân sách theo từng ngày cho ăn uống, di chuyển và vé tham quan giúp bạn kiểm soát chi tiêu dễ dàng.',
          'Ăn tại các quán địa phương, đi phương tiện công cộng khi có thể và so sánh giá trước khi đặt dịch vụ cũng là những cách đơn giản để giảm chi phí.',
        ],
      },
    ],
    tip:
      'Luôn mang theo một ít tiền mặt mệnh giá nhỏ, vì không phải nơi nào cũng nhận thanh toán bằng thẻ hoặc chuyển khoản.',
  },
];

/** Tìm bài viết theo id */
export const getArticleById = (id: string): TravelArticle | undefined =>
  TRAVEL_ARTICLES.find((article) => article.id === id);

/**
 * Thời gian đọc ước tính: đếm số chữ trong bài, khoảng 200 chữ / phút
 */
export const getReadTime = (article: TravelArticle): string => {
  const allText = [
    article.title,
    article.summary,
    article.tip,
    ...article.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets || [])]),
  ].join(' ');
  const wordCount = allText.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(wordCount / 200));
  return `${minutes} phút đọc`;
};
