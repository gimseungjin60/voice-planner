// 시연용 예시 데이터: 실제 학기처럼 보이게 만든 가짜 데이터 (scripts/seed-demo.js가 DB에 넣는다)
// 날짜는 모두 '기준 월요일'에서 며칠 떨어졌는지로 적는다 → 어느 주에 넣어도 요일이 맞는다
// 기준 월요일 전날 저녁 ~ 그 주에 보기 좋게 짰다 (지난 일은 완료, 이번 주 일은 남은 할 일)
// 교수 이름·메일 주소·실제 링크 같은 실제 사람·서비스 정보는 넣지 않는다

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const addDays = (ymd, n) =>
  new Date(Date.parse(ymd + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

// monday: 'YYYY-MM-DD' (월요일)
function build(monday) {
  const at = (d, hm) => `${addDays(monday, d)} ${hm}:00`;
  // 메일 요약에 넣는 날짜 글자. 예: 12/9(수)
  const md = (d) => {
    const ymd = addDays(monday, d);
    return `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8))}(${WEEK[new Date(ymd + "T12:00:00Z").getUTCDay()]})`;
  };

  // 과목 + 시간표 [요일(0=일), 시작, 끝, 강의실]
  const subjects = [
    {
      key: "web",
      name: "웹개발실습",
      color: "#F5A86C",
      schedules: [[1, "13:35", "16:15", "5호관 411호"]],
    },
    {
      key: "cap",
      name: "심화응용프로젝트",
      color: "#6C8EF5",
      schedules: [[1, "18:10", "19:55", "7호관 318호"]],
    },
    {
      key: "spring",
      name: "스프링프레임워크",
      color: "#A98BF0",
      schedules: [[3, "09:55", "12:35", "4호관 407호"]],
    },
    {
      key: "pai",
      name: "피지컬AI응용",
      color: "#E57373",
      schedules: [[3, "14:30", "17:10", "4호관 404호"]],
    },
    {
      key: "os",
      name: "운영체제",
      color: "#7CC9A0",
      schedules: [[4, "09:55", "12:35", "4호관 406호"]],
    },
    {
      key: "dig",
      name: "디지털공학응용",
      color: "#56C2D6",
      schedules: [[4, "16:20", "19:00", "4호관 402호"]],
    },
  ];

  // 음성 메모 (짧은 메모 + 강의 녹음). 요약은 AI가 쓰는 형식 그대로: 상대 날짜 대신 실제 날짜
  const memos = [
    {
      key: "m_spring_lec",
      subject: "spring",
      type: "lecture",
      sec: 2280,
      at: at(-5, "12:37"),
      transcript:
        "오늘은 JPA 연관관계 매핑을 실습합니다. 게시글과 댓글처럼 일대다 관계에서는 다 쪽인 댓글이 외래 키를 가지므로 댓글 엔티티가 연관관계의 주인이 됩니다. 주인이 아닌 쪽에는 mappedBy를 써서 읽기 전용으로 둡니다. 로딩은 지연 로딩을 기본으로 쓰고, 목록을 조회할 때 쿼리가 여러 번 나가는 N+1 문제는 페치 조인으로 해결합니다. 기말 프로젝트에서도 게시판 목록에 페치 조인을 적용했는지 확인하겠습니다.",
      summary:
        "• 일대다 관계에서는 외래 키를 가진 '다' 쪽이 연관관계의 주인이다\n• 주인이 아닌 쪽은 mappedBy로 읽기 전용으로 둔다\n• 기본은 지연 로딩, 목록 조회의 N+1 문제는 페치 조인으로 해결한다\n\n[시험 포인트]\n★ 연관관계의 주인과 mappedBy\n★ N+1 문제와 페치 조인",
    },
    {
      key: "m_os_lec",
      subject: "os",
      type: "lecture",
      sec: 2460,
      at: at(-4, "12:38"),
      transcript:
        "오늘은 5장 CPU 스케줄링을 이어서 보겠습니다. FCFS는 먼저 도착한 프로세스부터 처리하는 가장 단순한 방식입니다. 구현은 쉽지만 실행 시간이 긴 프로세스가 앞에 있으면 뒤의 프로세스가 오래 기다리는 호위 효과가 생깁니다. SJF는 실행 시간이 가장 짧은 프로세스를 먼저 처리해서 평균 대기 시간이 가장 짧습니다. 다만 실행 시간을 미리 알 수 없어서 과거 값으로 예측해야 합니다. 라운드 로빈은 타임 퀀텀만큼 번갈아 실행합니다. 퀀텀이 너무 크면 FCFS와 같아지고, 너무 작으면 문맥 교환 비용이 커집니다. 시험에는 간트 차트를 그려서 평균 대기 시간을 계산하는 문제가 나옵니다.",
      summary:
        "• FCFS는 도착 순서대로 처리한다. 긴 작업이 앞에 있으면 호위 효과가 생긴다\n• SJF는 실행 시간이 짧은 작업부터 처리해 평균 대기 시간이 가장 짧다\n• 라운드 로빈은 타임 퀀텀만큼 번갈아 실행한다\n• 퀀텀이 크면 FCFS와 같아지고, 작으면 문맥 교환 비용이 커진다\n\n[시험 포인트]\n★ 간트 차트로 평균 대기 시간 계산하기\n★ 타임 퀀텀 크기와 문맥 교환 비용의 관계",
    },
    {
      key: "m_dig",
      subject: "dig",
      type: "memo",
      sec: 7,
      at: at(-4, "19:04"),
      transcript:
        "디지털공학 교수님이 다음 주 목요일 수업 전까지 카운터 회로 설계 과제 내라고 하셨어",
      summary: `카운터 회로 설계 과제 ${md(3)} 16:20까지`,
    },
    {
      key: "m_cap",
      subject: "cap",
      type: "memo",
      sec: 9,
      at: at(-3, "17:22"),
      transcript:
        "캡스톤 최종 보고서 초안 다음 주 금요일 저녁 여섯 시까지 써서 조원들한테 공유하기. 그리고 내일 시연 영상 찍기로 했어",
      summary: `최종 보고서 초안 ${md(4)} 18:00까지 · 시연 영상 촬영 ${md(-2)}`,
    },
    {
      key: "m_lib",
      subject: null,
      type: "memo",
      sec: 5,
      at: at(-2, "11:06"),
      transcript: "다음 주 토요일까지 도서관 책 반납하기",
      summary: `도서관 책 반납 ${md(5)}까지`,
    },
    {
      key: "m_web",
      subject: "web",
      type: "memo",
      sec: 8,
      at: at(-1, "13:15"),
      transcript:
        "웹개발실습 발표 자료 오늘 저녁 여덟 시까지 만들고, 내일 수업 시간에 기말 발표하기",
      summary: `발표 자료 만들기 ${md(-1)} 20:00까지 · 기말 발표 ${md(0)}`,
    },
    {
      key: "m_os",
      subject: "os",
      type: "memo",
      sec: 5,
      at: at(-1, "18:42"),
      transcript: "내일 밤까지 운영체제 5장 연습문제 풀어야 해",
      summary: `5장 연습문제 풀이 ${md(0)}까지`,
    },
  ];

  // 할 일. source: manual 직접 · ai 음성 메모 · voice 음성 비서 · gmail 메일 후보 · notion · lms
  // ext: 외부 서비스에서 온 것처럼 보이는 표시 (실제 링크가 아니라서 '원본 열기' 버튼은 안 뜬다)
  const tasks = [
    // --- 남은 할 일 (이번 주 ~ 다음 주) ---
    {
      key: "t_present",
      subject: "web",
      memo: "m_web",
      title: "기말 발표 (AI 바이브 코딩)",
      due: at(0, "16:15"),
      priority: "high",
      status: "doing",
      source: "ai",
      created: at(-1, "13:15"),
    },
    {
      key: "t_os5",
      subject: "os",
      memo: "m_os",
      title: "5장 연습문제 풀이",
      due: at(0, "23:59"),
      priority: "mid",
      status: "todo",
      source: "ai",
      created: at(-1, "18:42"),
    },
    {
      key: "t_minutes",
      subject: "cap",
      title: "팀 회의록 정리",
      due: at(1, "18:00"),
      priority: "low",
      status: "todo",
      source: "notion",
      ext: "demo-notion-1",
      created: at(-3, "20:10"),
    },
    {
      key: "t_spring_crud",
      subject: "spring",
      title: "게시판 CRUD 실습 제출",
      due: at(2, "09:55"),
      priority: "high",
      status: "todo",
      source: "lms",
      ext: "demo-lms-1",
      created: at(-5, "13:00"),
    },
    {
      key: "t_pai_report",
      subject: "pai",
      title: "센서 데이터 수집 실습 보고서",
      due: at(2, "23:59"),
      priority: "mid",
      status: "todo",
      source: "lms",
      ext: "demo-lms-2",
      created: at(-5, "17:30"),
    },
    {
      key: "t_dig_counter",
      subject: "dig",
      memo: "m_dig",
      title: "카운터 회로 설계 과제",
      due: at(3, "16:20"),
      priority: "mid",
      status: "doing",
      source: "ai",
      created: at(-4, "19:04"),
    },
    {
      key: "t_ask",
      subject: null,
      title: "지도교수 상담 질문 정리",
      due: at(4, "13:00"),
      priority: "low",
      status: "todo",
      source: "voice",
      created: at(-1, "17:05"),
    },
    {
      key: "t_cap_report",
      subject: "cap",
      memo: "m_cap",
      title: "최종 보고서 초안 작성·공유",
      due: at(4, "18:00"),
      priority: "high",
      status: "doing",
      source: "ai",
      created: at(-3, "17:22"),
    },
    {
      key: "t_lib",
      subject: null,
      memo: "m_lib",
      title: "도서관 책 반납",
      due: at(5, "18:00"),
      priority: "low",
      status: "todo",
      source: "ai",
      created: at(-2, "11:06"),
    },
    {
      key: "t_cap_final",
      subject: "cap",
      title: "캡스톤 최종 발표",
      due: at(7, "18:10"),
      priority: "high",
      status: "todo",
      source: "gmail",
      created: at(-4, "10:15"),
    },
    {
      key: "t_os_final",
      subject: "os",
      title: "기말고사 (5~9장)",
      due: at(10, "09:55"),
      priority: "high",
      status: "todo",
      source: "lms",
      ext: "demo-lms-3",
      created: at(-6, "09:00"),
    },
    // --- 끝낸 할 일 (지난 2주, 주간 리포트용) ---
    {
      key: "d_web_submit",
      subject: "web",
      title: "기말고사 과제 - AI 바이브 코딩 발표 제출",
      due: at(-1, "23:59"),
      priority: "high",
      status: "done",
      source: "lms",
      ext: "demo-lms-4",
      created: at(-13, "09:00"),
      done: at(-1, "17:40"),
    },
    {
      key: "d_web_ppt",
      subject: "web",
      memo: "m_web",
      title: "발표 자료(PPT) 만들기",
      due: at(-1, "20:00"),
      priority: "high",
      status: "done",
      source: "ai",
      created: at(-1, "13:15"),
      done: at(-1, "16:55"),
    },
    {
      key: "d_cap_video",
      subject: "cap",
      memo: "m_cap",
      title: "캡스톤 시연 영상 촬영",
      due: at(-2, "18:00"),
      priority: "mid",
      status: "done",
      source: "ai",
      created: at(-3, "17:22"),
      done: at(-2, "16:40"),
    },
    {
      key: "d_web_erd",
      subject: "web",
      title: "ERD 정리해서 문서에 넣기",
      due: at(-3, "18:00"),
      priority: "mid",
      status: "done",
      source: "notion",
      ext: "demo-notion-2",
      created: at(-6, "21:00"),
      done: at(-3, "15:10"),
    },
    {
      key: "d_spring_jpa",
      subject: "spring",
      title: "JPA 연관관계 실습 제출",
      due: at(-3, "23:59"),
      priority: "mid",
      status: "done",
      source: "lms",
      ext: "demo-lms-5",
      created: at(-10, "13:00"),
      done: at(-4, "21:15"),
    },
    {
      key: "d_dig_ff",
      subject: "dig",
      title: "플립플롭 실험 보고서",
      due: at(-4, "16:20"),
      priority: "mid",
      status: "done",
      source: "manual",
      created: at(-9, "19:10"),
      done: at(-5, "23:05"),
    },
    {
      key: "d_os4",
      subject: "os",
      title: "4장 연습문제 풀이",
      due: at(-5, "23:59"),
      priority: "mid",
      status: "done",
      source: "voice",
      created: at(-8, "12:40"),
      done: at(-5, "22:30"),
    },
    {
      key: "d_pai_motor",
      subject: "pai",
      title: "모터 제어 실습 제출",
      due: at(-6, "23:59"),
      priority: "mid",
      status: "done",
      source: "lms",
      ext: "demo-lms-6",
      created: at(-12, "17:30"),
      done: at(-6, "20:05"),
    },
    {
      key: "d_club",
      subject: null,
      title: "동아리 회비 납부",
      due: at(-7, "18:00"),
      priority: "low",
      status: "done",
      source: "manual",
      created: at(-9, "10:00"),
      done: at(-7, "12:30"),
    },
    {
      key: "d_spring_sec",
      subject: "spring",
      title: "스프링 시큐리티 로그인 실습",
      due: at(-9, "23:59"),
      priority: "mid",
      status: "done",
      source: "lms",
      ext: "demo-lms-7",
      created: at(-16, "13:00"),
      done: at(-9, "22:40"),
    },
    {
      key: "d_os3",
      subject: "os",
      title: "3장 요약 노트 정리",
      due: at(-10, "23:59"),
      priority: "low",
      status: "done",
      source: "manual",
      created: at(-13, "12:40"),
      done: at(-10, "21:00"),
    },
    {
      key: "d_dig_quiz",
      subject: "dig",
      title: "논리 게이트 퀴즈 준비",
      due: at(-11, "16:20"),
      priority: "mid",
      status: "done",
      source: "ai",
      created: at(-14, "19:00"),
      done: at(-12, "23:30"),
    },
    {
      key: "d_cap_mid",
      subject: "cap",
      title: "캡스톤 중간 점검 자료",
      due: at(-12, "18:00"),
      priority: "high",
      status: "done",
      source: "notion",
      ext: "demo-notion-3",
      created: at(-17, "20:00"),
      done: at(-12, "16:00"),
    },
  ];

  // 일정. google = 구글 캘린더에서 불러온 것처럼 보이는 일정, manual = 앱에서 만든 일정
  const events = [
    {
      provider: "google",
      title: "편의점 알바",
      start: at(-10, "18:00"),
      end: at(-10, "22:00"),
      location: null,
    },
    {
      provider: "google",
      title: "캡스톤 조 회의",
      start: at(-7, "16:30"),
      end: at(-7, "17:30"),
      location: "도서관 스터디룸",
    },
    {
      provider: "google",
      title: "편의점 알바",
      start: at(-6, "17:00"),
      end: at(-6, "22:00"),
      location: null,
    },
    {
      provider: "google",
      title: "편의점 알바",
      start: at(-3, "18:00"),
      end: at(-3, "22:00"),
      location: null,
    },
    {
      provider: "manual",
      title: "캡스톤 시연 영상 촬영",
      start: at(-2, "14:00"),
      end: at(-2, "17:00"),
      location: "7호관 318호",
    },
    {
      provider: "manual",
      title: "기말 발표 리허설",
      start: at(-1, "20:30"),
      end: at(-1, "21:30"),
      location: null,
    },
    {
      provider: "google",
      title: "점심 약속",
      start: at(0, "12:00"),
      end: at(0, "13:00"),
      location: "학생식당",
    },
    {
      provider: "google",
      title: "캡스톤 조 회의",
      start: at(0, "16:30"),
      end: at(0, "17:30"),
      location: "도서관 스터디룸",
    },
    {
      provider: "google",
      title: "치과 예약",
      start: at(1, "11:00"),
      end: at(1, "11:40"),
      location: "학교 앞 치과",
    },
    {
      provider: "google",
      title: "편의점 알바",
      start: at(1, "17:00"),
      end: at(1, "22:00"),
      location: null,
    },
    {
      provider: "google",
      title: "동아리 종강 총회",
      start: at(3, "19:30"),
      end: at(3, "21:30"),
      location: "학생회관 2층",
    },
    {
      provider: "google",
      title: "지도교수 상담",
      start: at(4, "14:00"),
      end: at(4, "14:30"),
      location: "4호관 교수연구실",
    },
    {
      provider: "google",
      title: "편의점 알바",
      start: at(4, "18:00"),
      end: at(4, "22:00"),
      location: null,
    },
    {
      provider: "manual",
      title: "운영체제 기말 스터디",
      start: at(5, "13:00"),
      end: at(5, "17:00"),
      location: "중앙도서관 스터디룸",
    },
    {
      provider: "google",
      title: "가족 모임",
      start: at(6, "12:00"),
      end: at(6, "14:00"),
      location: null,
    },
  ];

  // 받은 편지함 (메일에서 AI가 찾은 할 일 후보). 보낸 사람은 역할 이름만 쓴다
  const inbox = [
    {
      sender: "스프링프레임워크 조교",
      subject: "[스프링프레임워크] 기말 프로젝트 제출 안내",
      received: at(-3, "17:48"),
      subjectKey: "spring",
      title: "기말 프로젝트 제출",
      due: at(9, "23:59"),
      status: "pending",
      summary: `한 줄 요약: 게시판 기말 프로젝트 제출 방법과 마감 안내\n할 일: 프로젝트를 GitHub에 올리고 보고서와 함께 LMS에 제출\n마감: ${md(9)} 23:59\n제출·준비: GitHub 주소, 보고서 PDF, 실행 화면 캡처`,
    },
    {
      sender: "피지컬AI응용 조교",
      subject: "[피지컬AI응용] 기말 실습 평가 일정 및 준비물",
      received: at(-3, "14:10"),
      subjectKey: "pai",
      title: "기말 실습 평가 준비",
      due: at(9, "14:30"),
      status: "pending",
      summary: `한 줄 요약: 기말 실습 평가 일정과 준비물 안내\n할 일: 센서·모터 통합 실습을 조별로 시연\n마감: ${md(9)} 14:30 수업 시간\n제출·준비: 라즈베리파이 키트, 조별 시연 순서 확인`,
    },
    {
      sender: "학생지원팀",
      subject: "[장학] 다음 학기 국가장학금 1차 신청 안내",
      received: at(-4, "09:30"),
      subjectKey: null,
      title: "국가장학금 1차 신청",
      due: at(16, "18:00"),
      status: "pending",
      summary: `한 줄 요약: 다음 학기 국가장학금 1차 신청 기간 안내\n할 일: 한국장학재단 누리집에서 신청하고 서류 제출\n마감: ${md(16)} 18:00\n제출·준비: 가구원 동의, 필요 서류 확인`,
    },
    {
      sender: "심화응용프로젝트 조교",
      subject: "[심화응용프로젝트] 최종 발표 일정 및 평가 기준 안내",
      received: at(-4, "10:12"),
      subjectKey: "cap",
      title: "캡스톤 최종 발표",
      due: at(7, "18:10"),
      status: "accepted",
      task: "t_cap_final",
      summary: `한 줄 요약: 캡스톤 최종 발표 순서와 평가 기준 안내\n할 일: 조별 10분 발표와 시연 준비\n마감: ${md(7)} 18:10 수업 시간\n제출·준비: 발표 자료, 시연 영상, 최종 보고서`,
    },
    {
      sender: "학사지원팀",
      subject: "[학사] 동계 계절학기 수강신청 안내",
      received: at(-6, "13:40"),
      subjectKey: null,
      title: "계절학기 수강신청",
      due: at(8, "17:00"),
      status: "ignored",
      summary: `한 줄 요약: 동계 계절학기 수강신청 기간 안내\n할 일: 수강을 원하면 기간 안에 신청\n마감: ${md(8)} 17:00\n제출·준비: 학생 포털에서 신청`,
    },
  ];

  return { subjects, memos, tasks, events, inbox };
}

// 오늘과 가장 가까운 월요일 (일요일에 넣으면 다음 날, 화~목에 넣으면 그 주 월요일)
function nearestMonday(todayYmd) {
  const dow = new Date(todayYmd + "T12:00:00Z").getUTCDay();
  const back = (dow + 6) % 7; // 이번 주 월요일까지 며칠 전인지
  return addDays(todayYmd, back <= 3 ? -back : 7 - back);
}

module.exports = { build, nearestMonday, addDays };
