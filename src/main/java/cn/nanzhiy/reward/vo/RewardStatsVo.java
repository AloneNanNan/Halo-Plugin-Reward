package cn.nanzhiy.reward.vo;

import java.math.BigDecimal;
import lombok.Data;

/**
 * 打赏汇总统计，仅统计已确认的记录。
 */
@Data
public class RewardStatsVo {

    private int totalCount;

    private BigDecimal totalAmount = BigDecimal.ZERO;

    private int monthCount;

    private BigDecimal monthAmount = BigDecimal.ZERO;
}
