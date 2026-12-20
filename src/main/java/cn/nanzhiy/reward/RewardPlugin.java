package cn.nanzhiy.reward;

import cn.nanzhiy.reward.extension.RewardRecord;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import run.halo.app.extension.Scheme;
import run.halo.app.extension.SchemeManager;
import run.halo.app.extension.index.IndexSpecs;
import run.halo.app.plugin.BasePlugin;
import run.halo.app.plugin.PluginContext;

@Slf4j
@Component
public class RewardPlugin extends BasePlugin {

    /** 必须与 plugin.yaml 中的 metadata.name 一致，用于拼接模板与资源路径。 */
    public static final String NAME = "plugin-reward";

    private final SchemeManager schemeManager;

    public RewardPlugin(PluginContext pluginContext, SchemeManager schemeManager) {
        super(pluginContext);
        this.schemeManager = schemeManager;
    }

    @Override
    public void start() {
        schemeManager.register(RewardRecord.class, indexSpecs -> {
            // 排序索引必须复用 resolveRewardTime，未填时间的记录才能按入库时间排序
            indexSpecs.add(IndexSpecs.<RewardRecord, Instant>single("spec.rewardTime", Instant.class)
                .indexFunc(RewardRecord::resolveRewardTime));

            indexSpecs.add(IndexSpecs.<RewardRecord, String>single("spec.status", String.class)
                .indexFunc(record -> record.getSpec() == null ? null : record.getSpec().getStatus()));

            indexSpecs.add(IndexSpecs.<RewardRecord, String>single("spec.nickname", String.class)
                .indexFunc(record -> record.getSpec() == null ? null : record.getSpec().getNickname()));

            indexSpecs.add(IndexSpecs.<RewardRecord, String>single("spec.message", String.class)
                .indexFunc(record -> record.getSpec() == null ? null : record.getSpec().getMessage()));

            indexSpecs.add(IndexSpecs.<RewardRecord, String>single("spec.transactionNo", String.class)
                .indexFunc(record -> record.getSpec() == null ? null : record.getSpec().getTransactionNo()));
        });
        log.info("plugin-reward started");
    }

    @Override
    public void stop() {
        schemeManager.unregister(Scheme.buildFromType(RewardRecord.class));
        log.info("plugin-reward stopped");
    }
}
