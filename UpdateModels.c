using System;

[Serializable]
public class VersionInfo
{
    public string platform;
    public string channel;
    public string latestExternalVersion;
    public string minSupportedExternalVersion;
    public int latestInternalVersion;
    public int minSupportedInternalVersion;
    public string externalUpdateUrl;
    public string internalPackageUrl;
    public long internalPackageSizeBytes;
    public string internalPackageSha256;
    public bool forceInternalUpdate;
    public string releaseNotesAr;
    public string releaseNotesEn;
}

public enum UpdateState
{
    Idle, Checking, UpdateAvailable, Downloading, Verifying, Applying, Success, Error
}

public struct UpdateContext
{
    public bool isForced;
    public bool isExternal;
    public string message;
    public float progress;
}