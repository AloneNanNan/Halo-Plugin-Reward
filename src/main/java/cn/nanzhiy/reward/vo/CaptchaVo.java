package cn.nanzhiy.reward.vo;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class CaptchaVo {

    /** 验证码标识，提交时需一并回传。 */
    private String id;

    /** PNG 图片的 data URI（data:image/png;base64,...）。 */
    private String image;
}
