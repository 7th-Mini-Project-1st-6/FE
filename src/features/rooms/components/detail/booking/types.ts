/** 결제하기를 누를 때 넘기는 예약 내용 */
export type BookingSummary =
  | {
      type: "hourly";
      date: string;
      start: string;
      end: string;
      hours: number;
      people: number;
      totalCredit: number;
    }
  | {
      type: "monthly";
      startDate: string;
      endDate: string;
      months: number;
      people: number;
      totalCredit: number;
    };
